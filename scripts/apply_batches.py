"""
apply_batches.py  —  STEP 4/4: Apply Gemini Responses
======================================================

Reads all batches/gemini_resp_XX.json files that you saved manually from Gemini,
appends valid rows to vit_dataset.csv, marks post IDs as done, and retrains the model.

Usage:
  python scripts/apply_batches.py [--no-retrain] [--push]
  
  --no-retrain  Skip retraining after merging (useful for a quick CSV-only update)
  --push        Git commit + push after retrain (only runs if retrain succeeds)

Full workflow reminder:
  STEP 1  python scripts/auto_pipeline.py [--hours 72]
  STEP 2  python scripts/generate_batches.py
  STEP 3  [MANUAL] Paste each gemini_batch_XX.txt into https://gemini.google.com
            Save the JSON response as batches/gemini_resp_XX.json
  STEP 4  python scripts/apply_batches.py [--push]   ← YOU ARE HERE
"""

import argparse, csv, datetime, json, os, subprocess, sys

SCRIPTS          = os.path.dirname(os.path.abspath(__file__))
ROOT             = os.path.dirname(SCRIPTS)
DONE_F           = os.path.join(SCRIPTS, "vit_pipeline_done.json")
FEEDBACK_DONE_F  = os.path.join(SCRIPTS, "vit_feedback_done.json")
DATASET          = os.path.join(SCRIPTS, "vit_dataset.csv")
BATCH_DIR        = os.path.join(SCRIPTS, "batches")
TRAIN            = os.path.join(SCRIPTS, "train_model.py")
BUILD_SOURCES    = os.path.join(SCRIPTS, "build_sources.py")

CSV_FIELDS = ["rank", "gender", "group", "beds", "ac", "block", "got_it", "tier", "url"]

def load_csv():
    if not os.path.exists(DATASET):
        return []
    with open(DATASET, encoding="utf-8") as f:
        return list(csv.DictReader(f))

def save_csv(rows):
    with open(DATASET, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=CSV_FIELDS, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)

def dedup_key(row):
    return (str(row.get("url","")), str(row.get("block","")),
            str(row.get("beds","")), str(row.get("ac","")))

def is_valid(row):
    try:
        rank = row.get("rank")
        if rank is not None and (int(rank) < 1 or int(rank) > 9500):
            return False
    except (ValueError, TypeError):
        return False
    g = str(row.get("gender","")).upper()
    if g and g not in ("M", "F"):
        return False
    return True

# ── DB helpers ────────────────────────────────────────────────────────────

def _read_env_var(key: str) -> str | None:
    """Read a var from env, or from .env.local / .env in project root."""
    if key in os.environ:
        return os.environ[key]
    for fname in (".env.local", ".env"):
        fpath = os.path.join(ROOT, fname)
        if os.path.exists(fpath):
            with open(fpath, encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line.startswith("#") or "=" not in line:
                        continue
                    k, _, v = line.partition("=")
                    if k.strip() == key:
                        return v.strip().strip('"').strip("'")
    return None


# FIXED: too_high ("↓ % is too high") means LOWER chance -> got_it = 0
#        too_low  ("↑ % is too low")  means HIGHER chance -> got_it = 1
SIGNAL_TO_GOT_IT = {
    "too_high": 0,
    "too_low":  1,
    "correct":  None,
}


def fetch_db_submissions(done_ids_set: set) -> tuple[list[dict], list[str]]:
    """
    Connect to PostgreSQL, fetch RoomDataSubmission (tier 3) AND
    CounsellingHelper2027Submission (tier 0 actual allotments) rows whose id
    is not already in done_ids_set.
    """
    import re
    db_url = _read_env_var("DIRECT_URL") or _read_env_var("DATABASE_URL")
    if not db_url:
        print("  [DB] DATABASE_URL/DIRECT_URL not found — skipping DB feedback.")
        return [], []

    try:
        import psycopg2
        import psycopg2.extras
    except ImportError:
        print("  [DB] psycopg2 not installed — skipping DB feedback.")
        return [], []

    try:
        conn = psycopg2.connect(db_url, connect_timeout=10)
    except Exception as e:
        print(f"  [DB] Could not connect to database: {e}")
        return [], []

    rows_out, new_ids = [], []
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(
                'SELECT id, rank, gender, "group", block, beds, ac, signal, "createdAt"'
                ' FROM "RoomDataSubmission"'
                ' ORDER BY "createdAt" ASC'
            )
            records = cur.fetchall()

            cur.execute(
                'SELECT id, rank, "nriStatus", "genderSplit", "allottedBlock", "roomConfiguration", "createdAt"'
                ' FROM "CounsellingHelper2027Submission"'
                ' ORDER BY "createdAt" ASC'
            )
            helper_records = cur.fetchall()
    except Exception as e:
        print(f"  [DB] Query failed: {e}")
        conn.close()
        return [], []
    finally:
        conn.close()

    for rec in records:
        sid = rec["id"]
        if sid in done_ids_set:
            continue
        got_it = SIGNAL_TO_GOT_IT.get(rec["signal"])
        if got_it is None:
            continue
        rows_out.append({
            "rank":   rec["rank"],
            "gender": rec["gender"].upper() if rec["gender"] else None,
            "group":  rec["group"],
            "beds":   rec["beds"],
            "ac":     1 if rec["ac"] else 0,
            "block":  rec["block"].upper(),
            "got_it": got_it,
            "tier":   3,
            "url":    f"db:{sid}",
        })
        new_ids.append(sid)

    for rec in helper_records:
        sid = f"helper:{rec['id']}"
        if sid in done_ids_set:
            continue
        if rec["nriStatus"] == "NRI" or not (1 <= rec["rank"] <= 7500):
            continue
        m = re.match(r"^\s*(\d+)\s*Bed\s*(Non[\s-]*AC|AC)\s*$", str(rec["roomConfiguration"]), re.I)
        if not m:
            continue
        beds = int(m.group(1))
        ac = 0 if "non" in m.group(2).lower() else 1
        gender = "M" if rec["genderSplit"] == "Male" else "F"
        rows_out.append({
            "rank":   rec["rank"],
            "gender": gender,
            "group":  None,
            "beds":   beds,
            "ac":     ac,
            "block":  rec["allottedBlock"].upper().strip(),
            "got_it": 1,
            "tier":   0,
            "url":    sid,
        })
        new_ids.append(sid)

    return rows_out, new_ids


# ── Gemini helpers ─────────────────────────────────────────────────────────

def gemini_to_csv_rows(extracted_rows, tier=2):
    """Convert extracted JSON objects to CSV row dicts (one per block)."""
    out = []
    for row in extracted_rows:
        blocks = row.get("blocks") or []
        if not blocks:
            blocks = [None]
        for blk in blocks:
            r = {
                "rank":    row.get("rank"),
                "gender":  (row.get("gender") or "").upper() or None,
                "group":   row.get("group"),
                "beds":    row.get("beds"),
                "ac":      row.get("ac"),
                "block":   blk,
                "got_it":  row.get("got_it"),
                "tier":    tier,
                "url":     row.get("url",""),
            }
            # Coerce blanks to None
            for k, v in r.items():
                if v == "" or v == "null":
                    r[k] = None
            out.append(r)
    return out

parser = argparse.ArgumentParser(description="STEP 4/4 — Apply Gemini responses to CSV, retrain, optionally push")
parser.add_argument("--no-retrain", action="store_true", help="Skip retraining after merging")
parser.add_argument("--db-only",    action="store_true", help="Sync DB submissions and retrain without gemini_resp.json")
parser.add_argument("--push",       action="store_true", help="Git commit + push after successful retrain")
parser.add_argument("--yes",        action="store_true", help="Skip confirmation prompt (used by run_pipeline.py)")
args = parser.parse_args()

# --- Load existing state ---
existing_rows = load_csv()
existing_keys = {dedup_key(r) for r in existing_rows}
done_ids      = set(json.load(open(DONE_F, encoding="utf-8")))
feedback_done = set(json.load(open(FEEDBACK_DONE_F, encoding="utf-8"))) if os.path.exists(FEEDBACK_DONE_F) else set()

added_total = 0
new_done_ids = []

# --- Find response file (single: gemini_resp.json) ---
resp_path = os.path.join(BATCH_DIR, "gemini_resp.json")
ids_path  = os.path.join(BATCH_DIR, "gemini_ids.json")

if not args.db_only:
    if not os.path.exists(resp_path):
        print(f"ERROR: {resp_path} not found.")
        print("Paste gemini_prompt.txt into https://gemini.google.com and save the response as batches/gemini_resp.json (or pass --db-only)")
        sys.exit(1)

    # --- Confirmation prompt ---
    ids_preview = []
    if os.path.exists(ids_path):
        ids_preview = json.load(open(ids_path, encoding="utf-8"))
    print(f"\nReady to apply:")
    print(f"  gemini_resp.json  ({os.path.getsize(resp_path):,} bytes)")
    print(f"  {len(ids_preview)} post IDs will be marked done")
    print(f"  CSV currently has {len(existing_rows)} rows")
    print(f"  Retrain: {'no (--no-retrain)' if args.no_retrain else 'yes'}")
    print(f"  Push:    {'yes (--push)' if args.push else 'no'}")
    if not args.yes:
        ans = input("\nProceed? [y/N] ").strip().lower()
        if ans != "y":
            print("Aborted.")
            sys.exit(0)

    for resp_file, resp_path, ids_path in [("gemini_resp.json", resp_path, ids_path)]:
        print(f"\nProcessing {resp_file} …")

        # Load response
        with open(resp_path, encoding="utf-8") as f:
            raw = f.read().strip()
        # Strip markdown fences if any
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.lstrip().startswith("json"):
                raw = raw.lstrip()[4:]
            raw = raw.strip()
        try:
            extracted = json.loads(raw)
            if isinstance(extracted, dict):
                extracted = [extracted]
        except json.JSONDecodeError as e:
            print(f"  ERROR: could not parse JSON — {e}")
            continue

        csv_rows = gemini_to_csv_rows(extracted)
        added = 0
        for r in csv_rows:
            if not is_valid(r):
                continue
            k = dedup_key(r)
            if k not in existing_keys:
                existing_rows.append(r)
                existing_keys.add(k)
                added += 1

        print(f"  Extracted {len(extracted)} objects → {len(csv_rows)} rows → {added} new unique added")
        added_total += added

        # Mark IDs as done
        if os.path.exists(ids_path):
            batch_ids = json.load(open(ids_path, encoding="utf-8"))
            for bid in batch_ids:
                if bid not in done_ids:
                    done_ids.add(bid)
                    new_done_ids.append(bid)

# --- Merge DB user-feedback submissions ---
print("\nFetching user-submitted feedback from DB …")
db_rows, new_feedback_ids = fetch_db_submissions(feedback_done)
db_added = 0
for r in db_rows:
    if not is_valid(r):
        continue
    k = dedup_key(r)
    if k not in existing_keys:
        existing_rows.append(r)
        existing_keys.add(k)
        db_added += 1
    key = r["url"] if r["url"].startswith("helper:") else r["url"].removeprefix("db:")
    feedback_done.add(key)  # always mark even if deduped

if new_feedback_ids:
    print(f"  {len(new_feedback_ids)} new DB records → {db_added} unique rows added (tier 3)")
    added_total += db_added
else:
    print("  No new DB submissions (or DB not reachable).")

# --- Save CSV ---
save_csv(existing_rows)
print(f"\nTotal new rows added to vit_dataset.csv: {added_total}")
print(f"Total CSV rows now: {len(existing_rows)}")

# --- Save done IDs ---
with open(DONE_F, "w", encoding="utf-8") as f:
    json.dump(list(done_ids), f)
print(f"Done IDs checkpoint: {len(done_ids)} total")

# --- Save feedback done IDs ---
with open(FEEDBACK_DONE_F, "w", encoding="utf-8") as f:
    json.dump(list(feedback_done), f)
print(f"DB feedback checkpoint: {len(feedback_done)} total processed")

# --- Delete gemini_resp.json so it can't be re-applied accidentally ---
if not args.db_only and os.path.exists(resp_path):
    os.remove(resp_path)
    print(f"\nDeleted {resp_path} (paste a fresh Gemini response next run)")

# --- Retrain ---
retrain_ok = False
if args.no_retrain:
    print("\nSkipping retrain (--no-retrain).")
else:
    print("\nRetraining model …")
    result = subprocess.run(
        [sys.executable, TRAIN],
        capture_output=False,
        text=True,
    )
    if result.returncode == 0:
        print("Model retrained successfully.")
        retrain_ok = True
        # Rebuild sources.json so RoomPredictor "show sources" stays in sync
        print("Rebuilding sources.json …")
        src_result = subprocess.run(
            [sys.executable, BUILD_SOURCES],
            capture_output=False,
            text=True,
        )
        if src_result.returncode != 0:
            print("Warning: build_sources.py failed — sources.json may be stale.")
    else:
        print("Retrain failed — check output above.")

# --- Git push ---
if args.push:
    if not retrain_ok:
        print("\n[--push] Skipping git push because retrain was skipped or failed.")
    else:
        print("\nPushing to git …")
        ROOT      = os.path.dirname(SCRIPTS)
        DATASET_CSV  = DATASET
        DONE_FILE    = DONE_F
        POSTS_FILE   = os.path.join(SCRIPTS, "vit_posts.json")
        PREDICTIONS  = os.path.join(ROOT, "public", "predictions.json")
        SOURCES      = os.path.join(ROOT, "public", "sources.json")
        dt  = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")
        msg = f"Manual pipeline: +{added_total} rows (Gemini + DB feedback)  [{dt}]"
        subprocess.run(["git", "-C", ROOT, "add",
                        DATASET_CSV, PREDICTIONS, SOURCES,
                        DONE_FILE, POSTS_FILE,
                        FEEDBACK_DONE_F], check=True)
        subprocess.run(["git", "-C", ROOT, "commit", "-m", msg], check=True)
        subprocess.run(["git", "-C", ROOT, "push", "origin", "main"], check=True)
        print("  Pushed ✓")
