from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
import jwt

from ..config import get_settings
from ..database import get_db
from ..models import User, Session as UserSession
from ..schemas import LoginRequest, TwoFAVerifyRequest, UserOut
from ..security import (
    verify_password, create_access_token, create_refresh_token, hash_token,
    verify_totp, set_auth_cookies, clear_auth_cookies, get_current_user, log_audit
)

settings = get_settings()
router = APIRouter(prefix="/admin/auth", tags=["Admin Auth"])


@router.post("/login")
def admin_login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated")

    if user.totp_secret:
        temp_token = create_access_token(user.id, user.role, two_fa_verified=False)
        return {"requires_2fa": True, "temp_token": temp_token}

    access_token = create_access_token(user.id, user.role, two_fa_verified=True)
    refresh_token = create_refresh_token()

    db.add(UserSession(
        user_id=user.id,
        refresh_hash=hash_token(refresh_token),
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    ))
    user.last_login_at = datetime.now(timezone.utc)
    log_audit(db, user.id, "auth.login", "user", user.id, ip=request.client.host if request.client else None)
    db.commit()

    set_auth_cookies(response, access_token, refresh_token)
    return {
        "requires_2fa": False,
        "access_token": access_token,
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "is_active": user.is_active,
            "has_2fa": bool(user.totp_secret),
            "last_login_at": user.last_login_at,
        },
    }


@router.post("/2fa/verify")
def verify_2fa(payload: TwoFAVerifyRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    try:
        decoded = jwt.decode(payload.temp_token, settings.SECRET_KEY, algorithms=["HS256"])
        user_id = decoded.get("sub")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired 2FA session")

    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user or not user.totp_secret:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid 2FA configuration")

    if not verify_totp(user.totp_secret, payload.code.strip()):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid 2FA code")

    access_token = create_access_token(user.id, user.role, two_fa_verified=True)
    refresh_token = create_refresh_token()
    db.add(UserSession(
        user_id=user.id,
        refresh_hash=hash_token(refresh_token),
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    ))
    user.last_login_at = datetime.now(timezone.utc)
    log_audit(db, user.id, "auth.login_2fa", "user", user.id, ip=request.client.host if request.client else None)
    db.commit()

    set_auth_cookies(response, access_token, refresh_token)
    return {
        "access_token": access_token,
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "is_active": user.is_active,
            "has_2fa": True,
            "last_login_at": user.last_login_at,
        },
    }


@router.post("/refresh")
def refresh_session(request: Request, response: Response, db: Session = Depends(get_db)):
    raw_refresh = request.cookies.get("wellsun_refresh")
    if not raw_refresh:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing refresh token")
    sess = db.query(UserSession).filter(UserSession.refresh_hash == hash_token(raw_refresh)).first()
    if not sess or sess.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh session expired")

    user = db.query(User).filter(User.id == sess.user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User inactive")

    new_access = create_access_token(user.id, user.role, two_fa_verified=True)
    new_refresh = create_refresh_token()
    sess.refresh_hash = hash_token(new_refresh)
    sess.expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    db.commit()
    set_auth_cookies(response, new_access, new_refresh)
    return {"access_token": new_access}


@router.post("/logout")
def admin_logout(request: Request, response: Response, db: Session = Depends(get_db)):
    raw_refresh = request.cookies.get("wellsun_refresh")
    if raw_refresh:
        db.query(UserSession).filter(UserSession.refresh_hash == hash_token(raw_refresh)).delete()
        db.commit()
    clear_auth_cookies(response)
    return {"message": "Logged out"}


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "is_active": user.is_active,
        "has_2fa": bool(user.totp_secret),
        "last_login_at": user.last_login_at,
    }
