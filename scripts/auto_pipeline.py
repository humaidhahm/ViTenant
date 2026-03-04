"""
auto_pipeline.py  —  Full automation: scrape → Gemini → retrain → push

Usage:
  python scripts/auto_pipeline.py [--hours 12] [--dry-run] [--no-push]

Steps:
  1. Scrape r/VIT for last N hours (default 12), resumable checkpoint
  2. Identify new posts (not yet processed by pipeline)
  3. Send to Gemini in batches: extract structured rows + validate uncertain CSV rows
  4. Append valid new rows to vit_dataset.csv
  5. Snapshot model performance BEFORE retraining
  6. Retrain model (train_model.py)
  7. Snapshot performance AFTER retraining
  8. Print before/after comparison table
  9. Git commit + push (skip with --dry-run or --no-push)

Requirements:
  pip install google-generativeai requests pandas
  GEMINI_API_KEY=... in .env or environment

Output files updated:
  scripts/vit_posts.json        (scraper checkpoint)
  scripts/vit_pipeline_done.json (tracks which post IDs were processed)
  scripts/vit_dataset.csv       (new rows appended)
  public/predictions.json       (retrained model output)
"""

import argparse
import csv
import datetime
import json
import os
import subprocess
import sys
import time

import pandas as pd
import requests

# ── Paths ──────────────────────────────────────────────────────────────────────

ROOT         = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS      = os.path.dirname(os.path.abspath(__file__))
POSTS_FILE   = os.path.join(SCRIPTS, "vit_posts.json")
DONE_FILE    = os.path.join(SCRIPTS, "vit_pipeline_done.json")
DATASET_CSV  = os.path.join(SCRIPTS, "vit_dataset.csv")
TRAIN_SCRIPT = os.path.join(SCRIPTS, "train_model.py")
PREDICTIONS  = os.path.join(ROOT, "public", "predictions.json")

SUBREDDIT = "VIT"
BASE      = "https://old.reddit.com"
HEADERS   = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/122.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json",
}

# Checkpoints for performance comparison
PERF_RANKS  = [500, 1000, 1300, 2000, 3000]
PERF_GROUPS = ["G1", "G2", "G3"]

GEMINI_MODEL = "gemini-1.5-flash"
BATCH_SIZE   = 15   # posts per Gemini call (keeps prompts under ~100k tokens)


# ── Load .env ─────────────────────────────────────────────────────────────────

def load_env():
    env_path = os.path.join(ROOT, ".env")
    if os.path.exists(env_path):
        with open(env_path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, _, v = line.partition("=")
                    k = k.strip()
                    v = v.strip().strip('"').strip("'")
                    if k not in os.environ:
                        os.environ[k] = v


# ── Reddit helpers (from scrape_reddit.py) ────────────────────────────────────

def reddit_get(url: str, retries: int = 8) -> dict:
    for attempt in range(retries):
        time.sleep(2)
        try:
            r = requests.get(url, headers=HEADERS, timeout=25)
        except requests.RequestException as e:
            print(f"  Network error: {e}. Retrying in 10s …")
            time.sleep(10)
            continue

        if r.status_code == 429:
            wait = 15 * (attempt + 1)
            print(f"  ⚠ Rate limited — waiting {wait}s …")
            time.sleep(wait)
            continue

        if r.status_code != 200:
            print(f"  HTTP {r.status_code} — retrying in 10s …")
            time.sleep(10)
            continue

        return r.json()

    raise RuntimeError(f"Failed after {retries} retries: {url}")


def get_cutoff(hours: int) -> datetime.datetime:
    return datetime.datetime.now(datetime.UTC) - datetime.timedelta(hours=hours)


def fetch_comments(permalink: str) -> list[str]:
    url  = f"{BASE}{permalink}.json?limit=500&depth=3"
    data = reddit_get(url)
    comments = []

    def walk(children):
        for item in children:
            d    = item.get("data", {})
            body = d.get("body", "").strip()
            if body and body not in ("[deleted]", "[removed]"):
                comments.append(body)
            replies = d.get("replies", "")
            if isinstance(replies, dict):
                walk(replies["data"]["children"])

    walk(data[1]["data"]["children"])
    return comments


def scrape(hours: int) -> list[dict]:
    """Returns ALL posts in checkpoint (existing + newly scraped)."""
    cutoff = get_cutoff(hours)

    posts        = json.load(open(POSTS_FILE, encoding="utf-8")) if os.path.exists(POSTS_FILE) else []
    existing_ids = {p["id"] for p in posts}

    print(f"  Cutoff     : {cutoff.strftime('%Y-%m-%d %H:%M UTC')}")
    print(f"  Checkpoint : {len(posts)} posts existing")

    # Phase 1 — discover new posts
    new_posts = []
    after     = None
    page      = 0

    while True:
        url = f"{BASE}/r/{SUBREDDIT}/new.json?limit=100"
        if after:
            url += f"&after={after}"

        page += 1
        print(f"  Listing page {page} …")
        data     = reddit_get(url)["data"]
        children = data.get("children", [])

        if not children:
            break

        stop = False
        for child in children:
            p       = child["data"]
            created = datetime.datetime.fromtimestamp(p["created_utc"], tz=datetime.UTC)

            if created < cutoff:
                stop = True
                break

            if p["id"] in existing_ids:
                continue

            new_posts.append({
                "id":        p["id"],
                "url":       f"https://reddit.com{p['permalink']}",
                "permalink": p["permalink"],
                "created":   created.isoformat(),
                "title":     p["title"].strip(),
                "content":   p.get("selftext", "").strip(),
                "comments":  [],
                "status":    "pending",
            })

        if stop or not data.get("after"):
            break

        after = data["after"]

    print(f"  {len(new_posts)} new posts found.")

    if new_posts:
        posts = new_posts + posts
        with open(POSTS_FILE, "w", encoding="utf-8") as f:
            json.dump(posts, f, ensure_ascii=False, indent=2)

    # Phase 2 — fetch comments for pending posts
    pending = [p for p in posts if p["status"] == "pending"]

    if pending:
        print(f"  Fetching comments for {len(pending)} pending posts …")
        for i, post in enumerate(pending, 1):
            print(f"    [{i}/{len(pending)}] {post['title'][:60]}")
            try:
                post["comments"] = fetch_comments(post["permalink"])
                post["status"]   = "done"
                print(f"           → {len(post['comments'])} comments ✓")
            except Exception as e:
                print(f"           → ERROR: {e}")

            with open(POSTS_FILE, "w", encoding="utf-8") as f:
                json.dump(posts, f, ensure_ascii=False, indent=2)

    return posts


# ── Gemini helpers ─────────────────────────────────────────────────────────────

GEMINI_SYSTEM = """You are a data extraction assistant for VIT Vellore hostel room allocation data.
Extract structured information from Reddit posts where students ask if they can get a specific hostel room with their rank.

For each post, return a JSON object with:
  "url":    the post URL (string)
  "rank":   allotment rank (integer 1-9999, or null if unclear)
  "gender": "M" for men's hostel (MH), "F" for ladies hostel (LH), null if unclear
  "group":  "G1" / "G2" / "G3" / "G4" based on first/second/third/fourth year, null if unclear
  "blocks": list of block letters mentioned (e.g. ["T", "L"]), empty list if none
  "beds":   sharing/bed count (integer 1-6) or null
  "ac":     1 if AC room, 0 if non-AC (NAC), null if not specified
  "got_it": 1 if comments say YES/possible, 0 if comments say NO/not possible, null if unclear

Block letters at VIT: A B C D DX E F G H J K L M MX R S T BX
Group clues: "first year" / "fresher" / "joining" → G1, "second year" → G2, "third year" → G3, "fourth year" → G4
"Joined in 2022" and current year is 2026 → G4. "Joined in 2023" → G3. "Joined in 2024" → G2. "Joined in 2025" → G1.
If post says "rank 520" and asks "can I get T block?" with comments saying "yes easily", got_it=1.
If comments are split or none, got_it=null.

Return ONLY a valid JSON array, no markdown, no explanation."""


def _call_gemini(prompt: str, api_key: str) -> str:
    """Call Gemini and return response text."""
    import ssl
    from google import genai
    from google.genai import types

    # Patch SSL at process level to bypass corporate/VPN certificate interception
    # (same approach as requests.get(verify=False) but for the genai SDK)
    _orig_ctx = ssl._create_default_https_context
    ssl._create_default_https_context = ssl._create_unverified_context
    try:
        client = genai.Client(api_key=api_key)
        resp   = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(system_instruction=GEMINI_SYSTEM),
        )
        return resp.text.strip()
    finally:
        ssl._create_default_https_context = _orig_ctx


def _parse_gemini_json(raw: str) -> list | dict | None:
    """Strip markdown fences and parse JSON."""
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.lstrip().startswith("json"):
            raw = raw.lstrip()[4:]
    raw = raw.strip()
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return None


def gemini_extract(posts_batch: list[dict], api_key: str) -> list[dict]:
    """Send a batch of posts to Gemini, get back structured rows."""
    items = []
    for p in posts_batch:
        comments_text = "\n".join(f"  • {c[:200]}" for c in p["comments"][:20])
        items.append(
            f"POST URL: {p['url']}\n"
            f"TITLE: {p['title']}\n"
            f"BODY: {p['content'][:500]}\n"
            f"COMMENTS:\n{comments_text or '  (none)'}"
        )

    prompt = "Extract data from these Reddit posts:\n\n" + "\n\n---\n\n".join(items)

    for attempt in range(3):
        try:
            raw  = _call_gemini(prompt, api_key)
            rows = _parse_gemini_json(raw)
            if isinstance(rows, list):
                return rows
            print(f"  Gemini attempt {attempt+1}: unexpected format, retrying …")
        except Exception as e:
            print(f"  Gemini attempt {attempt+1} failed: {e}")
        time.sleep(5)
    return []


def gemini_validate(uncertain_rows: list[dict], posts_lookup: dict, api_key: str) -> list[dict]:
    """
    Ask Gemini to re-evaluate rows from CSV that have got_it=-1 or missing group/gender.
    Returns corrected rows.
    """
    if not uncertain_rows:
        return []

    # Attach post text to each uncertain row for context
    items = []
    for row in uncertain_rows[:50]:   # cap at 50 to avoid huge prompt
        url  = row.get("url", "")
        post = posts_lookup.get(url, {})
        title    = post.get("title", "") if post else ""
        content  = post.get("content", "") if post else ""
        comments = post.get("comments", []) if post else []
        comments_text = "\n".join(f"  • {c[:200]}" for c in comments[:15])
        items.append(
            f"POST URL: {url}\nTITLE: {title}\nBODY: {content[:400]}\n"
            f"CURRENT VALUES: rank={row.get('rank')} gender={row.get('gender')} "
            f"group={row.get('group')} block={row.get('block')} "
            f"beds={row.get('beds')} ac={row.get('ac')} got_it={row.get('got_it')}\n"
            f"COMMENTS:\n{comments_text or '  (none)'}\n"
            f"Please re-extract/correct this row. Return JSON for just this one post."
        )

    # Send in small batches
    corrected = []
    VBATCH = 10
    for i in range(0, len(items), VBATCH):
        batch_items = items[i:i+VBATCH]
        prompt = "Re-evaluate and correct these uncertain rows:\n\n" + "\n\n---\n\n".join(batch_items)
        try:
            raw    = _call_gemini(prompt, api_key)
            result = _parse_gemini_json(raw)
            if isinstance(result, list):
                corrected.extend(result)
            elif isinstance(result, dict):
                corrected.append(result)
            else:
                print(f"  Gemini validate batch {i//VBATCH+1}: unexpected format")
        except Exception as e:
            print(f"  Gemini validate batch {i//VBATCH+1} failed: {e}")
        time.sleep(1)

    return corrected


# ── CSV helpers ───────────────────────────────────────────────────────────────

CSV_FIELDS = ["rank", "gender", "group", "beds", "ac", "block", "got_it", "tier", "url"]


def load_csv() -> list[dict]:
    if not os.path.exists(DATASET_CSV):
        return []
    with open(DATASET_CSV, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def save_csv(rows: list[dict]):
    with open(DATASET_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=CSV_FIELDS, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


def row_dedup_key(row: dict) -> tuple:
    return (
        str(row.get("url", "")),
        str(row.get("block", "")),
        str(row.get("beds", "")),
        str(row.get("ac", "")),
    )


def gemini_rows_to_csv(gemini_results: list[dict]) -> list[dict]:
    """Expand Gemini output (with blocks=[]) into one CSV row per block."""
    csv_rows = []
    for r in gemini_results:
        if not r.get("rank"):
            continue
        blocks = r.get("blocks") or []
        if not blocks:
            continue
        for block in blocks:
            csv_rows.append({
                "rank":   r.get("rank", ""),
                "gender": r.get("gender", ""),
                "group":  r.get("group", ""),
                "beds":   r.get("beds", ""),
                "ac":     r.get("ac", ""),
                "block":  block,
                "got_it": r.get("got_it", ""),
                "tier":   2,
                "url":    r.get("url", ""),
            })
    return csv_rows


# ── Performance snapshot ──────────────────────────────────────────────────────

def snapshot_performance() -> dict:
    """
    Returns dict: {group: {rank: count_above_30pct}}
    """
    if not os.path.exists(PREDICTIONS):
        return {}

    with open(PREDICTIONS, encoding="utf-8") as f:
        data = json.load(f)

    snap = {}
    for grp in PERF_GROUPS:
        snap[grp] = {}
        gdata = data.get("M", {}).get(grp, {})
        for rank in PERF_RANKS:
            cnt = 0
            for _, room_map in gdata.items():
                for _, pts in room_map.items():
                    idx = min(max(rank - 1, 0), len(pts) - 1)
                    if pts[idx][1] >= 0.30:
                        cnt += 1
            snap[grp][rank] = cnt
    return snap


def print_comparison(before: dict, after: dict):
    print("\n" + "=" * 65)
    print("  PERFORMANCE COMPARISON  (results ≥ 30%  •  MH only)")
    print("=" * 65)
    header = f"{'Group':<6}" + "".join(f"{'r'+str(r):>8}" for r in PERF_RANKS)
    print(header)
    print("-" * 65)
    for grp in PERF_GROUPS:
        b_row = before.get(grp, {})
        a_row = after.get(grp, {})
        b_line = f"{'[B]'+grp:<6}" + "".join(f"{b_row.get(r,'?'):>8}" for r in PERF_RANKS)
        a_line = f"{'[A]'+grp:<6}" + "".join(f"{a_row.get(r,'?'):>8}" for r in PERF_RANKS)
        deltas = []
        for r in PERF_RANKS:
            b, a = b_row.get(r, 0), a_row.get(r, 0)
            d = a - b
            deltas.append(f"{'+'+str(d) if d > 0 else str(d):>8}")
        d_line = f"{'Δ':>6}" + "".join(deltas)
        print(b_line)
        print(a_line)
        print(d_line)
        print()
    print("=" * 65)


# ── Main pipeline ─────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="VITenant auto data pipeline")
    parser.add_argument("--hours",    type=int,   default=12,    help="Scrape last N hours (default 12)")
    parser.add_argument("--dry-run",  action="store_true",       help="Don't push to git or overwrite CSV")
    parser.add_argument("--no-push",  action="store_true",       help="Skip git push")
    parser.add_argument("--no-train", action="store_true",       help="Skip retraining (just CSV update)")
    args = parser.parse_args()

    load_env()

    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        print("ERROR: GEMINI_API_KEY not set in .env or environment.")
        sys.exit(1)

    try:
        from google import genai as _genai_check
    except ImportError:
        print("ERROR: google-genai not installed. Run: pip install google-genai")
        sys.exit(1)

    print("\n" + "=" * 65)
    print(f"  VITenant Auto Pipeline  •  last {args.hours}h  •  r/{SUBREDDIT}")
    if args.dry_run:
        print("  [DRY RUN — no CSV or git changes will be saved]")
    print("=" * 65 + "\n")

    # ── Step 1: Scrape ────────────────────────────────────────────────────────
    print("STEP 1/6  Scraping Reddit …")
    all_posts = scrape(args.hours)
    done_posts = [p for p in all_posts if p["status"] == "done"]
    print(f"  Total done posts in checkpoint: {len(done_posts)}\n")

    # ── Step 2: Identify new posts (not yet processed by this pipeline) ───────
    print("STEP 2/6  Identifying new posts …")
    done_ids = set()
    if os.path.exists(DONE_FILE):
        with open(DONE_FILE, encoding="utf-8") as f:
            done_ids = set(json.load(f))

    new_posts = [p for p in done_posts if p["id"] not in done_ids]
    print(f"  {len(new_posts)} posts not yet processed by pipeline\n")

    if not new_posts:
        print("Nothing new to process. Exiting.")
        return

    # ── Step 3: Gemini extraction + validation ────────────────────────────────
    print("STEP 3/6  Gemini extraction …")

    # 3a. Extract from new posts
    all_new_rows = []
    for i in range(0, len(new_posts), BATCH_SIZE):
        batch = new_posts[i:i + BATCH_SIZE]
        print(f"  Batch {i//BATCH_SIZE + 1}/{(len(new_posts)+BATCH_SIZE-1)//BATCH_SIZE}  ({len(batch)} posts) …")
        rows = gemini_extract(batch, api_key)
        all_new_rows.extend(rows)
        time.sleep(2)

    print(f"  Gemini extracted {len(all_new_rows)} raw entries from new posts")

    # 3b. Validate uncertain existing CSV rows
    existing_csv = load_csv()
    uncertain = [
        r for r in existing_csv
        if str(r.get("got_it", "")) in ("-1", "", "?")
        or str(r.get("gender", "")) in ("", "?")
        or str(r.get("group", "")) in ("", "?", "None")
    ]
    print(f"  {len(uncertain)} uncertain existing rows to re-validate")

    if uncertain:
        posts_lookup = {p["url"]: p for p in done_posts}
        # URL in CSV is reddit.com/..., URL in posts is reddit.com/...  — match on url field
        corrected = gemini_validate(uncertain, posts_lookup, api_key)
        print(f"  Gemini corrected/re-evaluated {len(corrected)} rows")
    else:
        corrected = []

    # ── Step 4: Merge into CSV ─────────────────────────────────────────────────
    print("\nSTEP 4/6  Merging into CSV …")

    # Convert Gemini new rows to CSV format
    new_csv_rows = gemini_rows_to_csv(all_new_rows)

    # Load existing CSV
    existing = load_csv()
    existing_keys = {row_dedup_key(r) for r in existing}

    added = 0
    skipped = 0
    for row in new_csv_rows:
        key = row_dedup_key(row)
        if key not in existing_keys:
            existing.append(row)
            existing_keys.add(key)
            added += 1
        else:
            skipped += 1

    # Apply corrections to uncertain rows
    url_block_index = {(r.get("url",""), r.get("block","")): i for i, r in enumerate(existing)}
    corrected_count = 0
    for c in corrected:
        blocks = c.get("blocks") or []
        for block in blocks:
            key = (c.get("url",""), block)
            if key in url_block_index:
                idx = url_block_index[key]
                if c.get("group"):
                    existing[idx]["group"] = c["group"]
                if c.get("gender"):
                    existing[idx]["gender"] = c["gender"]
                if c.get("got_it") is not None:
                    existing[idx]["got_it"] = c["got_it"]
                corrected_count += 1

    print(f"  Added   : {added} new rows")
    print(f"  Skipped : {skipped} duplicates")
    print(f"  Updated : {corrected_count} corrected rows")
    print(f"  Total   : {len(existing)} rows in CSV")

    if not args.dry_run:
        save_csv(existing)
        # Mark these post IDs as processed
        done_ids.update(p["id"] for p in new_posts)
        with open(DONE_FILE, "w", encoding="utf-8") as f:
            json.dump(list(done_ids), f)
        print("  CSV saved ✓")
    else:
        print("  [DRY RUN] CSV not saved.")

    if added == 0 and corrected_count == 0:
        print("\nNo changes to CSV — skipping retrain and push.")
        return

    # ── Step 5: Snapshot BEFORE ───────────────────────────────────────────────
    print("\nSTEP 5/6  Snapshotting performance BEFORE retrain …")
    perf_before = snapshot_performance()
    print("  Done.")

    # ── Step 6: Retrain ───────────────────────────────────────────────────────
    if args.no_train:
        print("\nSTEP 6/6  [--no-train] Skipping retrain.")
        perf_after = perf_before
    else:
        print("\nSTEP 6/6  Retraining model …")
        python_exe = sys.executable
        result = subprocess.run(
            [python_exe, TRAIN_SCRIPT],
            capture_output=False,
            text=True,
        )
        if result.returncode != 0:
            print("  ERROR: train_model.py failed!")
            sys.exit(1)

        perf_after = snapshot_performance()

    # ── Print comparison ──────────────────────────────────────────────────────
    print_comparison(perf_before, perf_after)

    # ── Git push ──────────────────────────────────────────────────────────────
    if args.dry_run or args.no_push:
        print("\n[no-push] Skipping git commit/push.")
        return

    print("\nPushing to git …")
    dt = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")
    msg = f"Auto pipeline: +{added} rows from last {args.hours}h  [{dt}]"

    subprocess.run(["git", "-C", ROOT, "add",
                    DATASET_CSV, PREDICTIONS,
                    DONE_FILE, POSTS_FILE], check=True)
    subprocess.run(["git", "-C", ROOT, "commit", "-m", msg], check=True)
    subprocess.run(["git", "-C", ROOT, "push", "origin", "main"], check=True)
    print("  Pushed ✓")

    print(f"\nDone! +{added} new rows → model retrained → deployed.")


if __name__ == "__main__":
    main()
