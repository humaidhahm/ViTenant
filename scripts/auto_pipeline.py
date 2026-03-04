"""
auto_pipeline.py  —  STEP 1/4: Scrape Reddit
=============================================

NOTE: The Gemini API is NOT used here. All AI extraction is done manually.
See the workflow below.

  STEP 1  python scripts/auto_pipeline.py [--hours 72]
            → Scrapes r/VIT for the last N hours (default 72)
            → Updates scripts/vit_posts.json  (resumable checkpoint)

  STEP 2  python scripts/generate_batches.py
            → Reads vit_posts.json, splits posts into batches
            → Writes scripts/batches/gemini_batch_XX.txt  (one file per batch)
            → Writes scripts/batches/gemini_batch_XX_ids.json  (post IDs per batch)

  STEP 3  [MANUAL — do this in your browser]
            → Open https://gemini.google.com
            → For each gemini_batch_XX.txt: paste its full contents into Gemini
            → Copy Gemini's JSON response
            → Save it as  scripts/batches/gemini_resp_XX.json
              (XX must match the batch number, e.g. gemini_resp_01.json for batch 01)

  STEP 4  python scripts/apply_batches.py [--push]
            → Reads all gemini_resp_XX.json files
            → Validates + deduplicates rows
            → Appends new rows to scripts/vit_dataset.csv
            → Retrains the model (train_model.py)
            → Optionally git commits and pushes (--push flag)
"""

import argparse
import datetime
import json
import os
import time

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


# ── Reddit helpers ────────────────────────────────────────────────────────────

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


# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(
        description="STEP 1/4 — Scrape r/VIT and update vit_posts.json"
    )
    parser.add_argument(
        "--hours", type=int, default=72,
        help="Scrape posts from the last N hours (default: 72)"
    )
    args = parser.parse_args()

    print("=" * 65)
    print(f"  VITenant  •  Step 1/4: Reddit Scrape  •  last {args.hours}h  •  r/{SUBREDDIT}")
    print("=" * 65 + "\n")

    all_posts  = scrape(args.hours)
    done_posts = [p for p in all_posts if p["status"] == "done"]

    print(f"\n  ✓ Scrape complete.")
    print(f"    Total posts in checkpoint : {len(all_posts)}")
    print(f"    Posts with comments done  : {len(done_posts)}")
    print(f"    Checkpoint saved to       : scripts/vit_posts.json")

    print("\n" + "=" * 65)
    print("  NEXT STEPS")
    print("=" * 65)
    print("""
  STEP 2  python scripts/generate_batches.py
            Splits posts into batches and writes:
              scripts/batches/gemini_batch_XX.txt
              scripts/batches/gemini_batch_XX_ids.json

  STEP 3  [MANUAL — in your browser]
            For each gemini_batch_XX.txt:
              1. Open https://gemini.google.com
              2. Paste the full contents of the .txt file
              3. Copy Gemini's JSON array response
              4. Save it as  scripts/batches/gemini_resp_XX.json
                 (XX must match the batch number)

  STEP 4  python scripts/apply_batches.py [--push]
            Reads all gemini_resp_XX.json, validates rows,
            appends to vit_dataset.csv, retrains the model.
            Add --push to git commit + push when done.
""")


if __name__ == "__main__":
    main()

