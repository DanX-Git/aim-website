import io, json
import pandas as pd

def read_any(name, raw):
    """Turn a file into a table. Raises ValueError for binary files it cannot read."""
    ext = name.lower().rsplit(".", 1)[-1]
    if ext in ("xlsx", "xls"): return pd.read_excel(io.BytesIO(raw))
    if ext == "parquet": return pd.read_parquet(io.BytesIO(raw))
    if b"\x00" in raw: raise ValueError("binary")
    try: text = raw.decode("utf-8-sig")
    except UnicodeDecodeError: text = raw.decode("latin-1")
    if ext == "xml": return pd.read_xml(io.StringIO(text), parser="etree")
    if ext in ("json", "jsonl", "ndjson"):
        data = json.loads(text) if ext == "json" else [json.loads(l) for l in text.splitlines() if l.strip()]
        if isinstance(data, dict):
            data = next((v for v in data.values() if isinstance(v, list)), [data])
        df = pd.json_normalize([x if isinstance(x, dict) else {"value": x} for x in data])
        return df.apply(lambda c: c.map(lambda v: json.dumps(v) if isinstance(v, (list, dict)) else v))
    first = text.split("\n", 1)[0]
    sep = max(",;\t|", key=first.count)
    if ext in ("csv", "tsv") or first.count(sep):
        return pd.read_csv(io.StringIO(text), sep=sep if first.count(sep) else ",")
    return pd.DataFrame({"line": [l for l in text.splitlines() if l.strip()]})
