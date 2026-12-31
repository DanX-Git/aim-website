import numpy as np
import pandas as pd

def demo_data(n=1500, seed=7):
    """Synthetic e-commerce orders (seeded, so results are reproducible)."""
    r = np.random.default_rng(seed)
    price = {"Laptop": 900, "Headphones": 120, "Monitor": 260, "Keyboard": 60, "Webcam": 80}
    product = r.choice(list(price), n)
    qty = r.integers(1, 5, n)
    revenue = np.array([price[p] for p in product]) * qty
    cost = (revenue * r.uniform(.55, .85, n)).round(2)
    return pd.DataFrame({
        "order_id": np.arange(1, n + 1),
        "date": pd.Timestamp("2025-01-01") + pd.to_timedelta(r.integers(0, 365, n), "D"),
        "customer": [f"C{i:03}" for i in r.integers(1, 301, n)],
        "region": r.choice(["North", "South", "East", "West"], n),
        "product": product, "quantity": qty, "revenue": revenue,
        "cost": cost, "profit": (revenue - cost).round(2)})

def analyze(df):
    out = _profile(df)
    out["stats"], out["suggestions"] = advise(df.replace([np.inf, -np.inf], np.nan), out)
    return out

def _profile(df):
    if df.empty:
        raise ValueError("The dataset has no rows.")
    df = df.replace([np.inf, -np.inf], np.nan)
    cols = {str(c).strip().lower(): c for c in df.columns}
    out = {"rows": len(df), "duplicates": int(df.duplicated().sum()),
           "columns": [{"name": str(c), "type": str(df[c].dtype), "missing": int(df[c].isna().sum())} for c in df.columns],
           "kpis": {}, "monthly": [], "groups": {}}
    out["completeness"] = round(100 * float(df.notna().to_numpy().mean()), 1)
    if "revenue" not in cols:
        return out
    rev = pd.to_numeric(df[cols["revenue"]], errors="coerce")
    out["kpis"]["revenue"] = round(float(rev.sum()), 2)
    if "profit" in cols:
        profit = pd.to_numeric(df[cols["profit"]], errors="coerce")
        both = rev.notna() & profit.notna()
        out["kpis"]["profit"] = round(float(profit.sum()), 2)
        base = float(rev[both].sum())
        out["kpis"]["margin_pct"] = round(100 * float(profit[both].sum()) / base, 1) if base else None
    if "date" in cols:
        d = pd.to_datetime(df[cols["date"]], errors="coerce", format="mixed")
        m = rev.groupby(d.dt.strftime("%Y-%m")).sum()
        out["monthly"] = [{"month": k, "revenue": round(float(v), 2)} for k, v in m.items()]
    for key in ("region", "product"):
        if key in cols:
            g = rev.groupby(df[cols[key]].astype("string")).sum().sort_values(ascending=False).head(10)
            out["groups"][key] = [{"name": k, "revenue": round(float(v), 2)} for k, v in g.items()]
    return out

def advise(df, p):
    """Per-column statistics and rule-based next steps. No AI involved."""
    stats, tips, numeric = [], [], []
    if p["duplicates"]:
        tips.append(f"Remove {p['duplicates']} duplicate rows so totals are not counted twice.")
    for c in df.columns:
        name, v = str(c), df[c].dropna()
        missing = len(df) - len(v)
        if missing:
            tips.append(f"{name}: {missing} values are missing. " + ("Check whether this column is usable." if missing > .4 * len(df) else "Fill or remove them."))
        if v.empty:
            continue
        if len(df) > 1 and v.astype(str).nunique() == 1:
            tips.append(f"{name} has the same value everywhere, so it adds no insight.")
        if name.lower() == "id" or name.lower().endswith("_id"):
            continue
        if pd.api.types.is_numeric_dtype(v) and not pd.api.types.is_bool_dtype(v):
            low, high = v.quantile(.25), v.quantile(.75)
            fence = 1.5 * (high - low)
            odd = int(((v < low - fence) | (v > high + fence)).sum())
            numeric.append(c)
            stats.append({"name": name, "min": round(float(v.min()), 2), "median": round(float(v.median()), 2), "mean": round(float(v.mean()), 2), "max": round(float(v.max()), 2), "outliers": odd})
            if odd:
                tips.append(f"{name}: {odd} unusually high or low values. Check them before relying on averages.")
        else:
            counts = v.astype(str).value_counts()
            stats.append({"name": name, "unique": len(counts), "top": counts.index[0][:60], "share": round(100 * int(counts.iloc[0]) / len(v), 1)})
    if len(numeric) > 1:
        corr = df[numeric[:30]].corr()
        pairs = [(abs(corr.loc[a, b]), a, b) for i, a in enumerate(corr) for b in corr.columns[i + 1:] if pd.notna(corr.loc[a, b])]
        if pairs and max(pairs, key=lambda x: x[0])[0] >= .7:
            r, a, b = max(pairs, key=lambda x: x[0])
            tips.append(f"{a} and {b} move together strongly (r = {corr.loc[a, b]:.2f}). This is a link, not proof of cause.")
    k, g, m = p["kpis"], p["groups"], p["monthly"]
    for key, items in g.items():
        if len(items) > 1 and k.get("revenue", 0) > 0:
            tips.append(f"{items[0]['name']} leads by {key} ({100 * items[0]['revenue'] / k['revenue']:.0f}% of revenue). Protect it, and find out why {items[-1]['name']} trails.")
    if len(m) > 1 and m[-2]["revenue"] > 0:
        change = 100 * (m[-1]["revenue"] / m[-2]["revenue"] - 1)
        tips.append(f"Revenue changed {change:+.1f}% in the latest month. Confirm the month is complete before acting.")
    if "revenue" not in k:
        tips.append("For sales analysis, name your sales column revenue. You can still use Chart and SQL now.")
    return stats, tips or ["No obvious problems found. Compare groups in the Chart tab."]
