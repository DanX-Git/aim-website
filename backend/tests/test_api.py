import pandas as pd
from fastapi.testclient import TestClient
from app.analytics import analyze, demo_data
from app.main import app

c = TestClient(app)
def auth(email="files@x.com"):
    body = {"email": email, "password": "password123"}
    r = c.post("/api/auth/register", json=body)
    if r.status_code == 409: r = c.post("/api/auth/login", json=body)
    return {"Authorization": "Bearer " + r.json()["token"]}
def up(name, body, headers=None):
    return c.post("/api/datasets", files={"file": (name, body)}, headers=headers or auth())

def test_demo_totals_match_source():
    assert c.get("/api/demo").json()["kpis"]["revenue"] == demo_data().revenue.sum()

def test_margin_and_zero_revenue():
    assert analyze(pd.DataFrame({"revenue": [100], "profit": [25]}))["kpis"]["margin_pct"] == 25
    assert analyze(pd.DataFrame({"revenue": [0], "profit": [0]}))["kpis"]["margin_pct"] is None

def test_non_sales_data():
    r = up("a.csv", b"age,city\n3,x\n3,x\n").json()
    assert r["kpis"] == {} and r["duplicates"] == 1

def test_bad_files():
    assert up("a.exe", b"MZ\x00\x00").status_code == 415
    assert up("a.csv", b"").status_code == 422
    assert up("a.csv", b"a,b\n").status_code == 422
    assert up("a.csv", b"x" * (5 * 1024 * 1024 + 1)).status_code == 413

def test_many_formats():
    from app.main import attempts
    attempts.clear()
    for name, body in [("a.json", b'[{"a":1,"t":[1]},{"a":2,"t":[1]}]'), ("a.jsonl", b'{"a":1}\n{"a":2}\n'), ("a.tsv", b"a\tb\n1\t2\n3\t4\n"),
                       ("a.xml", b"<r><i><a>1</a></i><i><a>2</a></i></r>"), ("notes.log", b"started\nstopped\n")]:
        r = up(name, body)
        assert r.status_code == 201 and r.json()["rows"] == 2, name

def test_suggestions():
    r = analyze(pd.DataFrame({"x": [1, 2, 3, 4, 500, 500], "y": [2, 4, 6, 8, 1000, 1000]}))
    text = " ".join(r["suggestions"])
    assert "duplicate" in text and "move together" in text and r["stats"][0]["max"] == 500
