import io
import os
import uuid
from pathlib import Path
from typing import Tuple
from PIL import Image, ImageOps
import boto3
from fastapi import HTTPException, UploadFile

from .config import get_settings

settings = get_settings()

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_PDF_BYTES = 20 * 1024 * 1024  # 20 MB
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}


def _get_r2_client():
    return boto3.client(
        "s3",
        endpoint_url=settings.R2_ENDPOINT_URL,
        aws_access_key_id=settings.R2_ACCESS_KEY_ID,
        aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
        region_name="auto",
    )


def _save_bytes(relative_path: str, data: bytes, content_type: str) -> str:
    if settings.use_r2:
        client = _get_r2_client()
        client.put_object(
            Bucket=settings.R2_BUCKET_NAME,
            Key=relative_path,
            Body=data,
            ContentType=content_type,
        )
        base = settings.R2_PUBLIC_BASE_URL.rstrip("/")
        return f"{base}/{relative_path}"
    else:
        dest = Path(settings.UPLOAD_DIR) / relative_path
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        return f"/uploads/{relative_path.replace(os.sep, '/')}"


async def process_and_store_image(file: UploadFile, folder: str = "medicines") -> Tuple[str, str, str, str]:
    """Validate image, strip EXIF, convert to WebP in 3 sizes (lg/md/sm), and store."""
    raw = await file.read()
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image exceeds 5 MB limit")

    try:
        img = Image.open(io.BytesIO(raw))
        img.verify()
        img = Image.open(io.BytesIO(raw))
        img = ImageOps.exif_transpose(img)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid or corrupted image file")

    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")

    uid = uuid.uuid4().hex[:12]

    # Store original (re-encoded without EXIF)
    orig_buf = io.BytesIO()
    fmt = "PNG" if img.mode == "RGBA" else "JPEG"
    ext = "png" if fmt == "PNG" else "jpg"
    img.save(orig_buf, format=fmt, quality=92)
    url_original = _save_bytes(f"{folder}/{uid}_orig.{ext}", orig_buf.getvalue(), f"image/{'png' if ext == 'png' else 'jpeg'}")

    # Generate 3 WebP sizes: lg (1200), md (600), sm (300)
    urls = {}
    for label, max_dim in (("lg", 1200), ("md", 600), ("sm", 300)):
        resized = img.copy()
        resized.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        resized.save(buf, format="WEBP", quality=85, method=4)
        urls[label] = _save_bytes(f"{folder}/{uid}_{label}.webp", buf.getvalue(), "image/webp")

    return url_original, urls["lg"], urls["md"], urls["sm"]


async def store_pdf_file(file: UploadFile, folder: str = "documents") -> str:
    raw = await file.read()
    if len(raw) > MAX_PDF_BYTES:
        raise HTTPException(status_code=400, detail="PDF exceeds 20 MB limit")
    if not raw.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file")
    uid = uuid.uuid4().hex[:12]
    safe_name = "".join(c for c in (file.filename or "document.pdf") if c.isalnum() or c in "._-")
    return _save_bytes(f"{folder}/{uid}_{safe_name}", raw, "application/pdf")
