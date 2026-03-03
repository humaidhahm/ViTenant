"""
Reddit scraper for r/VIT — resumable, incremental.

Time window : yesterday 3:00 PM local time → now
Output      : scripts/vit_posts.json   (also used as checkpoint)

Resume logic:
  - On first run  : fetches post list, saves each post as {status:"pending"}
  - On re-run     : skips posts already marked {status:"done"}
  - Comments are fetched one post at a time and saved immediately after each
  → If the script crashes or gets rate-limited, just re-run it — picks up
    exactly where it stopped.

Requirements:
    pip install requests
"""

import requests, json, datetime, time, os

SUBREDDIT   = "VIT"
OUTPUT_FILE = os.path.join(os.path.dirname(__file__), "vit_posts.json")
BASE        = "https://old.reddit.com"
HEADERS     = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/122.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json",
}


# ── Time Window ───────────────────────────────────────────────────────────────

def get_cutoff() -> datetime.datetime:
    """Yesterday at 15:00 (3 PM) local time, converted to UTC."""
    local_tz      = datetime.datetime.now().astimezone().tzinfo
    yesterday     = datetime.datetime.now(local_tz).date() - datetime.timedelta(days=1)
    cutoff_local  = datetime.datetime(
        yesterday.year, yesterday.month, yesterday.day,
        15, 0, 0, tzinfo=local_tz
    )
    return cutoff_local.astimezone(datetime.UTC)


# ── HTTP helper ───────────────────────────────────────────────────────────────

def get(url: str, retries: int = 8) -> dict:
    for attempt in range(retries):
        time.sleep(2)   # always 2 s between requests
        try:
            r = requests.get(url, headers=HEADERS, timeout=25)
        except requests.RequestException as e:
            print(f"  Network error: {e}. Retrying in 10s …")
            time.sleep(10)
            continue

        if r.status_code == 429:
            wait = 15 * (attempt + 1)   # 15 s, 30 s, 45 s …
            print(f"  ⚠ Rate limited — waiting {wait}s …")
            time.sleep(wait)
            continue

        if r.status_code != 200:
            print(f"  HTTP {r.status_code} — retrying in 10s …")
            time.sleep(10)
            continue

        return r.json()

    raise RuntimeError(f"Failed after {retries} retries: {url}")


# ── Checkpoint helpers ────────────────────────────────────────────────────────

def load_checkpoint() -> list[dict]:
    if os.path.exists(OUTPUT_FILE):
        with open(OUTPUT_FILE, encoding="utf-8") as f:
            return json.load(f)
    return []


def save_checkpoint(posts: list[dict]):
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(posts, f, ensure_ascii=False, indent=2)


# ── Phase 1 : collect post list ───────────────────────────────────────────────

def collect_post_list(cutoff: datetime.datetime, existing_ids: set) -> list[dict]:
    """Page through /new until we hit the cutoff. Returns new post stubs."""
    new_posts = []
    after     = None
    page      = 0

    print(f"Collecting posts newer than {cutoff.strftime('%Y-%m-%d %H:%M UTC')} …\n")

    while True:
        url = f"{BASE}/r/{SUBREDDIT}/new.json?limit=100"
        if after:
            url += f"&after={after}"

        page += 1
        print(f"  Fetching page {page} …")
        data     = get(url)["data"]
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
                continue   # already checkpointed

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

    print(f"  Found {len(new_posts)} new posts.\n")
    return new_posts


# ── Phase 2 : fetch comments one post at a time ───────────────────────────────

def fetch_comments(permalink: str) -> list[str]:
    url  = f"{BASE}{permalink}.json?limit=500&depth=3"
    data = get(url)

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


# ── Main ──────────────────────────────────────────────────────────────────────

def scrape():
    cutoff = get_cutoff()
    posts  = load_checkpoint()

    existing_ids   = {p["id"] for p in posts}
    done_before    = sum(1 for p in posts if p["status"] == "done")
    pending_before = sum(1 for p in posts if p["status"] == "pending")

    print("=" * 60)
    print(f"  r/VIT scraper  |  from {cutoff.strftime('%b %d %H:%M UTC')} → now")
    print(f"  Checkpoint: {len(posts)} posts  ({done_before} done, {pending_before} pending)")
    print("=" * 60 + "\n")

    # Phase 1 — discover any new posts since last run
    new_stubs = collect_post_list(cutoff, existing_ids)
    if new_stubs:
        posts = new_stubs + posts   # newest first
        save_checkpoint(posts)
        print(f"Checkpoint saved ({len(posts)} total posts).\n")

    # Phase 2 — fetch comments for pending posts
    pending = [p for p in posts if p["status"] == "pending"]

    if not pending:
        print("Nothing pending — all posts already have comments fetched.")
    else:
        print(f"Fetching comments for {len(pending)} pending posts …\n")

        for i, post in enumerate(pending, 1):
            print(f"[{i}/{len(pending)}] {post['title'][:65]}")
            try:
                post["comments"] = fetch_comments(post["permalink"])
                post["status"]   = "done"
                print(f"         → {len(post['comments'])} comments  ✓")
            except Exception as e:
                print(f"         → ERROR: {e}  (will retry next run)")
                # status stays "pending" → retried on next run

            save_checkpoint(posts)  # save after EVERY post

    done_total = sum(1 for p in posts if p["status"] == "done")
    print(f"\nFinished. {done_total}/{len(posts)} posts complete → {OUTPUT_FILE}")


if __name__ == "__main__":
    scrape()
