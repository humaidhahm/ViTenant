"""
apply_batches.py
Reads all batches/gemini_resp_XX.json files, appends valid rows to vit_dataset.csv,
marks post IDs as done, then retrains the model.

Usage:
  python scripts/apply_batches.py [--no-retrain]
"""

import argparse, csv, json, os, subprocess, sys

SCRIPTS   = os.path.dirname(os.path.abspath(__file__))
ROOT      = os.path.dirname(SCRIPTS)
DONE_F    = os.path.join(SCRIPTS, "vit_pipeline_done.json")
DATASET   = os.path.join(SCRIPTS, "vit_dataset.csv")
BATCH_DIR = os.path.join(SCRIPTS, "batches")
TRAIN     = os.path.join(SCRIPTS, "train_model.py")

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

parser = argparse.ArgumentParser()
parser.add_argument("--no-retrain", action="store_true")
args = parser.parse_args()

# --- Load existing state ---
existing_rows = load_csv()
existing_keys = {dedup_key(r) for r in existing_rows}
done_ids      = set(json.load(open(DONE_F, encoding="utf-8")))

added_total = 0
new_done_ids = []

# --- Find all response files ---
resp_files = sorted(
    f for f in os.listdir(BATCH_DIR)
    if f.startswith("gemini_resp_") and f.endswith(".json")
)

if not resp_files:
    print("No response files found in scripts/batches/. Nothing to do.")
    sys.exit(0)

for resp_file in resp_files:
    resp_path = os.path.join(BATCH_DIR, resp_file)
    # Find matching IDs file
    num       = resp_file.replace("gemini_resp_","").replace(".json","")
    ids_path  = os.path.join(BATCH_DIR, f"gemini_batch_{num}_ids.json")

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

# --- Save CSV ---
save_csv(existing_rows)
print(f"\nTotal new rows added to vit_dataset.csv: {added_total}")
print(f"Total CSV rows now: {len(existing_rows)}")

# --- Save done IDs ---
with open(DONE_F, "w", encoding="utf-8") as f:
    json.dump(list(done_ids), f)
print(f"Done IDs checkpoint: {len(done_ids)} total")

# --- Retrain ---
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
    else:
        print("Retrain failed — check output above.")
