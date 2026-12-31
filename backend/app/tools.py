import io, json, sqlite3, time
from typing import Literal
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from .analytics import analyze, demo_data
from .db import Dataset, DatasetColumn, Session
from .main import current_user, owned
from .files import read_any
from .ai import AIUnavailable, answer, chat

router = APIRouter(prefix="/api/tools")

def load(i: int, uid: int = Depends(current_user)):
    if i == 0:
        return uid, "demo.csv", demo_data()
    with Session() as s:
        d = owned(s, i, uid)
        return uid, d.name, read_any(d.name, d.content)

def records(df):
    return json.loads(df.to_json(orient="records", date_format="iso"))

@router.get("/{i}/rows")
def rows(search: str = "", sort: str = "", desc: bool = False, page: int = 1, data=Depends(load)):
    df = data[2]
    if search:
        df = df[df.astype(str).apply(lambda c: c.str.contains(search, case=False, regex=False)).any(axis=1)]
    if sort in df.columns:
        df = df.sort_values(sort, ascending=not desc, key=lambda c: c.astype(str) if c.dtype == object else c)
    page = max(page, 1)
    return {"columns": list(map(str, data[2].columns)), "total": len(df), "rows": records(df.iloc[(page - 1) * 25:page * 25])}

@router.get("/{i}/chart")
def chart(x: str, y: str, agg: Literal["sum", "mean", "count"] = "sum", data=Depends(load)):
    df = data[2]
    if x not in df.columns or y not in df.columns:
        raise HTTPException(422, "Choose existing columns.")
    values = df[y] if agg == "count" else pd.to_numeric(df[y], errors="coerce")
    g = values.groupby(df[x].astype("string"))
    out = g.sum(min_count=1) if agg == "sum" else g.agg(agg)
    total = len(out)
    return {"total": total, "points": [{"x": k, "y": v} for k, v in json.loads(out.head(100).to_json()).items()]}

class Clean(BaseModel):
    op: Literal["drop_duplicates", "drop_missing", "fill_median"]

@router.post("/{i}/clean", status_code=201)
def clean(body: Clean, data=Depends(load)):
    uid, name, df = data
    if body.op == "drop_duplicates":
        new = df.drop_duplicates()
    elif body.op == "drop_missing":
        new = df.dropna()
    else:
        new = df.fillna(df.median(numeric_only=True))
    if new.empty:
        raise HTTPException(422, "That would remove every row.")
    result = analyze(new)
    with Session() as s:
        d = Dataset(user_id=uid, name="cleaned-" + name.rsplit(".", 1)[0][:180] + ".csv",
                    content=new.to_csv(index=False).encode(), profile=result,
                    columns=[DatasetColumn(**c) for c in result["columns"]])
        s.add(d)
        s.commit()
        return {"id": d.id, "before": len(df), "after": len(new), "missing_before": int(df.isna().sum().sum()), "missing_after": int(new.isna().sum().sum())}

class Query(BaseModel):
    sql: str = Field(max_length=2000)

ALLOWED = {sqlite3.SQLITE_SELECT, sqlite3.SQLITE_READ, sqlite3.SQLITE_FUNCTION}

@router.post("/{i}/sql")
def sql(q: Query, data=Depends(load)):
    con = sqlite3.connect(":memory:")
    try:
        data[2].to_sql("data", con, index=False)
        con.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 100_000)
        con.set_authorizer(lambda action, *_: sqlite3.SQLITE_OK if action in ALLOWED else sqlite3.SQLITE_DENY)
        end = time.monotonic() + 3
        con.set_progress_handler(lambda: time.monotonic() > end, 1000)
        cur = con.execute(q.sql)
        if not cur.description:
            raise HTTPException(400, "Enter a SELECT query.")
        found = cur.fetchmany(500)
        return {"columns": [c[0] for c in cur.description], "rows": [[v.hex() if isinstance(v, bytes) else None if isinstance(v, float) and abs(v) == float("inf") else v for v in r] for r in found]}
    except (sqlite3.Error, sqlite3.Warning, ValueError) as e:
        raise HTTPException(400, f"Query failed: {e}")
    finally:
        con.close()

class Question(BaseModel):
    question: str = Field(min_length=1, max_length=500)

@router.post("/{i}/ask")
def ask(body: Question, data=Depends(load)):
    return answer(body.question, analyze(data[2]))

class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=8000)

class Conversation(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=20)

asked: dict[int, list[float]] = {}

@router.post("/{i}/chat")
def converse(body: Conversation, data=Depends(load)):
    # Each reply costs money, so every account is limited.
    uid, t = data[0], time.monotonic()
    recent = [a for a in asked.get(uid, []) if t - a < 60]
    if len(recent) >= 15:
        raise HTTPException(429, "That is a lot of questions. Wait a minute and ask again.")
    asked[uid] = recent + [t]
    messages = [m.model_dump() for m in body.messages]
    if messages[0]["role"] != "user" or messages[-1]["role"] != "user":
        raise HTTPException(422, "A conversation must start and end with your message.")
    try:
        return chat(messages, analyze(data[2]))
    except AIUnavailable as e:
        raise HTTPException(503, str(e))
