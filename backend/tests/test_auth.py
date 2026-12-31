from app.main import attempts
from test_api import c, up, auth

def test_protected_and_login():
    attempts.clear()
    assert c.get("/api/datasets").status_code == 401
    auth("login@x.com")
    body = {"email": "login@x.com", "password": "password123"}
    assert c.post("/api/auth/register", json=body).status_code == 409
    assert c.post("/api/auth/login", json=body).status_code == 200
    assert c.post("/api/auth/login", json={**body, "password": "wrongpass1"}).status_code == 401

def test_ownership():
    a, b = auth("a@x.com"), auth("b@x.com")
    url = f"/api/datasets/{up('a.csv', b'x\n1\n', a).json()['id']}"
    assert c.get(url, headers=b).status_code == 404
    assert c.delete(url, headers=b).status_code == 404
    assert c.get("/api/datasets", headers=b).json() == []
    assert c.delete(url, headers=a).status_code == 204
    assert c.get(url, headers=a).status_code == 404

def test_rate_limit():
    attempts.clear()
    body = {"email": "no@x.com", "password": "password123"}
    codes = [c.post("/api/auth/login", json=body).status_code for _ in range(11)]
    assert codes[-1] == 429
    attempts.clear()
