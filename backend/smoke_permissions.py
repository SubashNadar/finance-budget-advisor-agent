from fastapi.testclient import TestClient
from app.main import app
from app.api.auth import get_current_user_sub, get_current_user_permissions

app.dependency_overrides[get_current_user_sub] = lambda: "auth0|smoke_test_user"

def run(label, perms):
    app.dependency_overrides[get_current_user_permissions] = lambda: set(perms)
    with TestClient(app) as client:
        r1 = client.get("/api/v1/finance/dashboard")
        r2 = client.post("/api/v1/chat/greeting")
        detail = f"  detail={r2.json().get('detail', '')}" if r2.status_code == 403 else ""
        print(f"{label:24s} perms={perms!r:40s} dashboard={r1.status_code}  chat={r2.status_code}{detail}")

run("no permissions", [])
run("visit only (no chat)", ["visit:access"])
run("visit + chat:access", ["visit:access", "chat:access"])
run("chat:access only (no visit)", ["chat:access"])
run("all:access", ["all:access"])
