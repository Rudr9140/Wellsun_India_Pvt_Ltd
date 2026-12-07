from fastapi.testclient import TestClient
from app.main import app


def test_public_and_admin_flows():
    with TestClient(app) as client:
        # 1. Health
        r = client.get("/health")
        assert r.status_code == 200

        # 2. Public home & catalog
        r = client.get("/api/v1/public/home")
        assert r.status_code == 200
        assert len(r.json()["new_launches"]) > 0

        r = client.get("/api/v1/public/medicines?q=Welpan")
        assert r.status_code == 200
        assert r.json()["total"] >= 1

        r = client.get("/api/v1/public/search/suggest?q=Pantoprazole")
        assert r.status_code == 200
        assert len(r.json()["brands"]) >= 1

        # 3. PDP
        r = client.get("/api/v1/public/medicines/welpan-dsr")
        assert r.status_code == 200
        assert r.json()["brand_name"] == "Welpan-DSR"
        assert r.json()["mrp"] is None  # hidden by default

        # 4. Admin Auth & RBAC
        r = client.post("/api/v1/admin/auth/login", json={"email": "sales@wellsun.in", "password": "Wellsun@2026"})
        assert r.status_code == 200
        # Sales executive cannot access /admin/users (Super Admin only)
        r_users = client.get("/api/v1/admin/users")
        assert r_users.status_code == 403

        # Super Admin login
        r = client.post("/api/v1/admin/auth/login", json={"email": "superadmin@wellsun.in", "password": "Wellsun@2026"})
        assert r.status_code == 200
        r_kpis = client.get("/api/v1/admin/dashboard/kpis")
        assert r_kpis.status_code == 200
        assert r_kpis.json()["kpis"]["live_medicines"] >= 12
