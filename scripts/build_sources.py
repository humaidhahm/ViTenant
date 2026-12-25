"""
Build public/sources.json — maps gender → block → roomKey → list of source URLs.
Used by RoomPredictor to show "show sources" per result row.
"""
import pandas as pd
import json, pathlib, re
from urllib.parse import urlparse

csv_path = pathlib.Path(__file__).parent / "vit_dataset.csv"
out_path  = pathlib.Path(__file__).parent.parent / "public" / "sources.json"

# All valid room combos per hostel (mirrors train_model.py)
MH_COMBOS = {
    "A": [(2,1),(2,0),(4,1),(4,0),(6,1)], "B": [(3,1),(3,0)],
    "BX": [(4,1),(4,0),(6,1),(6,0)], "C": [(2,0),(4,0)], "D": [(1,1),(1,0)],
    "DX": [(3,1),(3,0),(4,1),(4,0)], "E": [(2,0)], "F": [(2,0),(4,0),(6,0)],
    "G": [(1,1),(1,0),(4,1),(4,0)], "H": [(1,1),(1,0),(3,0)], "J": [(1,1),(1,0),(3,0)],
    "K": [(4,1),(6,1)], "L": [(1,1),(2,1),(2,0),(3,1),(4,1),(4,0),(6,1)],
    "M": [(2,1),(3,1),(6,1)], "MX": [(6,1)], "R": [(2,1),(3,1),(4,1)], "T": [(2,1),(3,1),(4,1)],
}
LH_COMBOS = {
    "A": [(2,1),(2,0),(3,1),(3,0),(4,1),(4,0)], "B": [(2,1),(2,0),(3,1),(3,0)],
    "C": [(2,0),(4,0)], "D": [(1,1),(1,0),(2,1),(2,0)], "E": [(2,0),(3,0),(4,0)],
    "F": [(2,0),(3,0),(4,0)], "H": [(2,1),(3,1),(4,1)], "J": [(2,1),(3,1),(4,1)],
    "S": [(2,1),(3,1),(4,1)],
}
COMBOS = {"M": MH_COMBOS, "F": LH_COMBOS}

# Blocks that are known AC-only or NAC-only (for imputation)
MH_NAC_ONLY = {"C", "E", "F"}
MH_AC_ONLY  = {"K", "M", "MX", "R", "T"}
LH_NAC_ONLY = {"C", "E", "F"}
LH_AC_ONLY  = {"H", "J", "S"}

def normalize_source_url(raw: str):
    """Return a public Reddit URL, or None for internal IDs / malformed values."""
    url = str(raw).strip()
    if not url or url.startswith(("db:", "helper:")):
        return None
    # Gemini sometimes saved markdown links: [https://...](https://...)
    md = re.match(r"^\[[^\]]*\]\((https?://[^)\s]+)\)$", url)
    if md:
        url = md.group(1).strip()
    if not re.match(r"^https?://", url, re.I):
        return None
    host = (urlparse(url).hostname or "").lower()
    if host != "reddit.com" and not host.endswith(".reddit.com"):
        return None
    return url


def impute_ac(gender, block, ac_raw):
    """Return inferred ac (0 or 1) or None if genuinely ambiguous."""
    if pd.notna(ac_raw) and int(ac_raw) in (0, 1):
        return int(ac_raw)
    if gender == "M":
        if block in MH_AC_ONLY:  return 1
        if block in MH_NAC_ONLY: return 0
    elif gender == "F":
        if block in LH_AC_ONLY:  return 1
        if block in LH_NAC_ONLY: return 0
    return None  # ambiguous — attach to all matching room keys

df = pd.read_csv(csv_path)
df = df.dropna(subset=["block", "url"])
df["gender"] = df["gender"].fillna("M")

sources: dict = {}

for _, row in df.iterrows():
    gender = str(row["gender"])
    block  = str(row["block"]).upper().strip()
    url    = normalize_source_url(row["url"])
    if not url:
        continue

    beds_raw = row.get("beds", None)
    ac_raw   = row.get("ac", None)

    beds_val = int(beds_raw) if pd.notna(beds_raw) and int(beds_raw) > 0 else None
    ac_val   = impute_ac(gender, block, ac_raw)

    combos = COMBOS.get(gender, {}).get(block, [])
    if not combos:
        continue  # block not in our combo map

    # Determine which room keys this source applies to
    matching_keys = []
    for (b, a) in combos:
        if beds_val is not None and b != beds_val:
            continue
        if ac_val is not None and a != ac_val:
            continue
        matching_keys.append(f"{b}_{'AC' if a == 1 else 'NAC'}")

    for room_key in matching_keys:
        bucket = sources.setdefault(gender, {}).setdefault(block, {}).setdefault(room_key, [])
        if url not in bucket:
            bucket.append(url)

out_path.write_text(json.dumps(sources, separators=(",", ":")))
total = sum(
    len(urls)
    for g in sources.values()
    for b in g.values()
    for urls in b.values()
)
print(f"sources.json: {len(sources)} genders, {total} source entries → {out_path}")
