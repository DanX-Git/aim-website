from test_api import c, up, auth

def test_sql_is_read_only():
    h = auth("sql@x.com")
    run = lambda q: c.post("/api/tools/0/sql", json={"sql": q}, headers=h)
    assert run("select count(*) from data").json()["rows"] == [[1500]]
    for q in ["drop table data", "delete from data", "attach 'x' as y", "pragma table_info(data)", "select 1; select 2"]:
        assert run(q).status_code == 400, q

def test_clean_keeps_original_and_is_private():
    h = auth("clean@x.com")
    i = up("a.csv", b"a\n1\n1\n", h).json()["id"]
    r = c.post(f"/api/tools/{i}/clean", json={"op": "drop_duplicates"}, headers=h).json()
    assert (r["before"], r["after"]) == (2, 1)
    assert c.get(f"/api/tools/{i}/rows", headers=h).json()["total"] == 2
    assert c.get(f"/api/tools/{i}/rows", headers=auth("other@x.com")).status_code == 404

def test_ask_without_key(monkeypatch):
    monkeypatch.delenv("AI_API_KEY", raising=False)
    r = c.post("/api/tools/0/ask", json={"question": "Best region?"}, headers=auth("ai@x.com")).json()
    assert r["answer"].startswith("Top region") and "no AI" in r["source"]

def test_chat_needs_login_and_key(monkeypatch):
    monkeypatch.delenv("AI_API_KEY", raising=False)
    body = {"messages": [{"role": "user", "content": "hello"}]}
    assert c.post("/api/tools/0/chat", json=body).status_code == 401
    r = c.post("/api/tools/0/chat", json=body, headers=auth("chat@x.com"))
    assert r.status_code == 503 and "AI_API_KEY" in r.json()["detail"]

def test_chat_sends_history_and_returns_text(monkeypatch):
    import httpx
    sent = {}
    def fake(url, **kw):
        sent.update(kw["json"])
        return httpx.Response(200, json={"content": [{"type": "thinking", "thinking": ""}, {"type": "text", "text": "Hi!"}]}, request=httpx.Request("POST", url))
    monkeypatch.setenv("AI_API_KEY", "test-key")
    monkeypatch.setattr("app.ai.httpx.post", fake)
    body = {"messages": [{"role": "user", "content": "a"}, {"role": "assistant", "content": "b"}, {"role": "user", "content": "c"}]}
    r = c.post("/api/tools/0/chat", json=body, headers=auth("chat2@x.com")).json()
    assert r["answer"] == "Hi!" and len(sent["messages"]) == 3
