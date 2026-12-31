import io, os, secrets, time
from datetime import timedelta
import bcrypt, jwt
import pandas as pd
from fastapi import Depends, FastAPI, HTTPException, Request, UploadFile
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from .analytics import analyze, demo_data
from .files import read_any
from fastapi.middleware.cors import CORSMiddleware
from .db import Base, Dataset, DatasetColumn, Session, User, engine, now

Base.metadata.create_all(engine)
app = FastAPI(title="AIM API")
FRONTEND_URL = os.getenv("FRONTEND_URL", "")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL] if FRONTEND_URL else [],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
MAX_BYTES = 5 * 1024 * 1024
SECRET = os.getenv("JWT_SECRET") or secrets.token_hex(32)  # unset: logins end on restart
DUMMY = bcrypt.hashpw(b"dummy", bcrypt.gensalt())
attempts: dict[str, list[float]] = {}

class Credentials(BaseModel):
    email: str = Field(max_length=254, pattern=r"^\s*[^@\s]+@[^@\s]+\.[^@\s]+\s*$")
    password: str = Field(min_length=8)

    @field_validator("password")
    @classmethod
    def fits_bcrypt(cls, v):
        if len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v

def limit(request: Request):
    ip, t = request.client.host, time.monotonic()
    recent = [a for a in attempts.get(ip, []) if t - a < 60]
    if len(recent) >= 10:
        raise HTTPException(429, "Too many attempts. Wait a minute and retry.")
    attempts[ip] = recent + [t]

def token(user_id):
    return {"token": jwt.encode({"sub": str(user_id), "exp": now() + timedelta(hours=8)}, SECRET, "HS256")}

def current_user(auth: HTTPAuthorizationCredentials | None = Depends(HTTPBearer(auto_error=False))):
    try:
        uid = int(jwt.decode(auth.credentials, SECRET, algorithms=["HS256"], options={"require": ["exp", "sub"]})["sub"])
    except (AttributeError, jwt.PyJWTError, ValueError):
        raise HTTPException(401, "Please log in again.")
    with Session() as s:
        if not s.get(User, uid):
            raise HTTPException(401, "Please log in again.")
    return uid

@app.post("/api/auth/register", status_code=201, dependencies=[Depends(limit)])
def register(c: Credentials):
    hashed = bcrypt.hashpw(c.password.encode(), bcrypt.gensalt()).decode()
    with Session() as s:
        user = User(email=c.email.strip().lower(), password_hash=hashed)
        s.add(user)
        try:
            s.commit()
        except IntegrityError:
            raise HTTPException(409, "That email is already registered.")
        return token(user.id)

@app.post("/api/auth/login", dependencies=[Depends(limit)])
def login(c: Credentials):
    with Session() as s:
        user = s.scalar(select(User).where(User.email == c.email.strip().lower()))
    ok = bcrypt.checkpw(c.password.encode(), user.password_hash.encode() if user else DUMMY)
    if not (user and ok):
        raise HTTPException(401, "Wrong email or password.")
    return token(user.id)

@app.get("/api/demo")
def demo():
    return analyze(demo_data())

@app.post("/api/datasets", status_code=201)
def upload(file: UploadFile, uid: int = Depends(current_user)):
    name = (file.filename or "").replace("\\", "/").split("/")[-1][-200:]
    raw = file.file.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise HTTPException(413, "File is larger than 5 MB.")
    try:
        result = analyze(read_any(name, raw))
    except Exception:
        raise HTTPException(415 if b"\x00" in raw else 422, "Could not read this file as data. Try CSV, Excel, JSON, XML, Parquet or plain text.")
    with Session() as s:
        d = Dataset(user_id=uid, name=name, content=raw, profile=result,
                    columns=[DatasetColumn(**c) for c in result["columns"]])
        s.add(d)
        s.commit()
        return {"id": d.id, "name": d.name, **result}

@app.get("/api/datasets")
def list_datasets(uid: int = Depends(current_user)):
    with Session() as s:
        q = select(Dataset.id, Dataset.name).where(Dataset.user_id == uid).order_by(Dataset.id.desc())
        return [{"id": i, "name": n} for i, n in s.execute(q)]

def owned(s, dataset_id, uid):
    d = s.get(Dataset, dataset_id)
    if not d or d.user_id != uid:
        raise HTTPException(404, "Dataset not found.")
    return d

@app.get("/api/datasets/{dataset_id}")
def get_dataset(dataset_id: int, uid: int = Depends(current_user)):
    with Session() as s:
        d = owned(s, dataset_id, uid)
        return {"id": d.id, "name": d.name, **d.profile}

@app.delete("/api/datasets/{dataset_id}", status_code=204)
def delete_dataset(dataset_id: int, uid: int = Depends(current_user)):
    with Session() as s:
        s.delete(owned(s, dataset_id, uid))
        s.commit()

from .tools import router
app.include_router(router)
