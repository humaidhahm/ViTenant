"""
auto_pipeline.py  —  STEP 1/4: Scrape Reddit
=============================================

Modes (auto-selected, in order):
  1. OFFICIAL OAUTH2 API (recommended — highest rate limit, works everywhere):
     Set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET in your environment or .env.local
     (create a free "script" app at https://www.reddit.com/prefs/apps).
  2. RSS ATOM FEEDS (no credentials needed):
     Uses Reddit's public Atom RSS feeds (/r/Vit/new.rss and /comments/<id>.rss)
     with Retry-After / exponential backoff when rate-limited (429).
  3. PULLPUSH ARCHIVE API (no credentials, works when Reddit blocks this IP):
     Used automatically if the RSS feeds fail. Note: PullPush's index can lag
     behind live Reddit, so add Reddit API credentials for fresh scraping.

Unauthenticated old.reddit.com / www.reddit.com .json scraping is no longer
used because Reddit returns 403 HTML block pages for it.

Usage:
  python scripts/auto_pipeline.py [--hours 72] [--all] [--limit 100]
"""

import argparse
import datetime
import html
import json
import os
import re
import time
import xml.etree.ElementTree as ET

import requests

ROOT       = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS    = os.path.dirname(os.path.abspath(__file__))
POSTS_FILE = os.path.join(SCRIPTS, "vit_posts.json")

SUBREDDIT = "Vit"
USER_AGENT = "python:vitenant-counselling-scraper:v2.0 (by /u/vitenant)"
ATOM_NS = {"a": "http://www.w3.org/2005/Atom"}

VIT_BLOCK_CODES = r"(?:BX|DX|MX|A|B|C|D|E|F|G|H|J|K|L|M|R|S|T)"
COUNSELLING_KEYWORDS = re.compile(
    r"\b("
    r"hostel|counsell\w*|councill\w*|allot\w*|ncgpa|rank\w*|"
    r"room\w*|bed|beds|sharing|roommate|nac|non[- ]?ac|"
    r"mh|lh|g1|g2|g3|g4|group\s*[1-4]|"
    rf"{VIT_BLOCK_CODES}\s*block|block\s*{VIT_BLOCK_CODES}|"
    r"[12346]\s*(?:bed|b|sharing)?\s*(?:ac|nac)"
    r")\b",
    re.IGNORECASE,
)


def read_env_var(key: str) -> str | None:
    if key in os.environ and os.environ[key].strip():
        return os.environ[key].strip()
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
                        val = v.strip().strip('"').strip("'")
                        if val:
                            return val
    return None


def strip_html(raw: str) -> str:
    if not raw:
        return ""
    text = html.unescape(raw)
    text = re.sub(r"<br\s*/?>", "\n", text, flags=re.I)
    text = re.sub(r"</p>", "\n", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    # Strip Reddit RSS footer noise like "submitted by /u/..."
    text = re.sub(r"\s*submitted by\s+/u/\S+.*$", "", text, flags=re.I | re.S)
    return text.strip()


def is_relevant(title: str, content: str) -> bool:
    return bool(COUNSELLING_KEYWORDS.search(f"{title}\n{content}"))


def get_oauth_token() -> str | None:
    cid = read_env_var("REDDIT_CLIENT_ID")
    secret = read_env_var("REDDIT_CLIENT_SECRET")
    if not cid or not secret:
        return None
    r = requests.post(
        "https://www.reddit.com/api/v1/access_token",
        auth=(cid, secret),
        data={"grant_type": "client_credentials"},
        headers={"User-Agent": USER_AGENT},
        timeout=20,
    )
    if r.status_code != 200:
        raise RuntimeError(
            f"Reddit OAuth failed (HTTP {r.status_code}): {r.text[:200]}\n"
            "Check REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET in .env.local."
        )
    return r.json()["access_token"]


def http_get_with_backoff(url: str, headers: dict, retries: int = 4) -> requests.Response:
    for attempt in range(retries):
        try:
            r = requests.get(url, headers=headers, timeout=25)
        except requests.RequestException as e:
            wait = 5 * (attempt + 1)
            print(f"  Network error: {e}. Retrying in {wait}s …")
            time.sleep(wait)
            continue

        if r.status_code == 200:
            # Respect Reddit rate-limit headers when present
            remaining = r.headers.get("X-Ratelimit-Remaining")
            reset = r.headers.get("X-Ratelimit-Reset")
            if remaining is not None:
                try:
                    if float(remaining) < 2 and reset:
                        sleep_s = min(60, max(2, int(float(reset)) + 1))
                        print(f"  Rate limit almost exhausted — sleeping {sleep_s}s …")
                        time.sleep(sleep_s)
                except ValueError:
                    pass
            return r

        if r.status_code == 429:
            retry_after = r.headers.get("Retry-After")
            wait = int(retry_after) + 2 if retry_after and retry_after.isdigit() else 10 * (attempt + 1)
            wait = min(wait, 30)
            print(f"  ⚠ Rate limited (429) — waiting {wait}s (attempt {attempt + 1}/{retries}) …")
            time.sleep(wait)
            continue

        if r.status_code in (401, 403):
            raise RuntimeError(
                f"Reddit returned HTTP {r.status_code} for {url}.\n"
                "Unauthenticated requests are blocked/throttled by Reddit.\n"
                "Fix: create a free 'script' app at https://www.reddit.com/prefs/apps "
                "and add REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET to .env.local."
            )

        if r.status_code == 404:
            raise RuntimeError(
                f"Reddit returned HTTP 404 for {url} (feed unavailable or endpoint changed)."
            )

        wait = 6 * (attempt + 1)
        print(f"  HTTP {r.status_code} — retrying in {wait}s …")
        time.sleep(wait)

    raise RuntimeError(f"Failed after {retries} retries: {url}")


# ── OAuth2 mode ───────────────────────────────────────────────────────────────

def fetch_posts_oauth(token: str, cutoff: datetime.datetime, max_posts: int) -> list[dict]:
    headers = {"Authorization": f"bearer {token}", "User-Agent": USER_AGENT}
    out = []
    after = None
    page = 0
    while len(out) < max_posts:
        page += 1
        url = f"https://oauth.reddit.com/r/{SUBREDDIT}/new?limit=100"
        if after:
            url += f"&after={after}"
        print(f"  [OAuth] Listing page {page} …")
        data = http_get_with_backoff(url, headers).json()["data"]
        children = data.get("children", [])
        if not children:
            break
        stop = False
        for child in children:
            p = child["data"]
            created = datetime.datetime.fromtimestamp(p["created_utc"], tz=datetime.UTC)
            if created < cutoff:
                stop = True
                break
            out.append({
                "id": p["id"],
                "url": f"https://www.reddit.com{p['permalink']}",
                "permalink": p["permalink"],
                "created": created.isoformat(),
                "title": p.get("title", "").strip(),
                "content": p.get("selftext", "").strip(),
                "comments": [],
                "status": "pending",
            })
        if stop or not data.get("after"):
            break
        after = data["after"]
        time.sleep(1)
    return out


def fetch_comments_oauth(token: str, permalink: str) -> list[str]:
    headers = {"Authorization": f"bearer {token}", "User-Agent": USER_AGENT}
    url = f"https://oauth.reddit.com{permalink}?limit=500&depth=4&sort=top"
    data = http_get_with_backoff(url, headers).json()
    comments: list[str] = []

    def walk(children):
        for item in children:
            if item.get("kind") != "t1":
                continue
            d = item.get("data", {})
            body = (d.get("body") or "").strip()
            if body and body not in ("[deleted]", "[removed]"):
                comments.append(body)
            replies = d.get("replies")
            if isinstance(replies, dict):
                walk(replies.get("data", {}).get("children", []))

    if len(data) > 1:
        walk(data[1].get("data", {}).get("children", []))
    return comments


# ── RSS Atom fallback mode ────────────────────────────────────────────────────

def fetch_posts_rss(cutoff: datetime.datetime, max_posts: int) -> list[dict]:
    headers = {"User-Agent": USER_AGENT, "Accept": "application/atom+xml, application/xml"}
    out = []
    seen_ids = set()
    after = None
    page = 0
    while len(out) < max_posts:
        page += 1
        url = f"https://www.reddit.com/r/{SUBREDDIT}/new.rss?limit=25"
        if after:
            url += f"&after={after}"
        print(f"  [RSS] Listing page {page} …")
        r = http_get_with_backoff(url, headers, retries=2)
        root = ET.fromstring(r.text)
        entries = root.findall("a:entry", ATOM_NS)
        if not entries:
            break
        last_fullname = None
        new_in_page = 0
        stop = False
        for entry in entries:
            raw_id = (entry.findtext("a:id", "", ATOM_NS) or "").strip()
            if not raw_id.startswith("t3_"):
                continue
            last_fullname = raw_id
            pid = raw_id[3:]
            if pid in seen_ids:
                continue
            seen_ids.add(pid)
            new_in_page += 1
            published = (entry.findtext("a:published", "", ATOM_NS) or entry.findtext("a:updated", "", ATOM_NS)).strip()
            try:
                created = datetime.datetime.fromisoformat(published.replace("Z", "+00:00"))
            except ValueError:
                continue
            if created < cutoff:
                stop = True
                break
            link_el = entry.find("a:link", ATOM_NS)
            href = link_el.attrib.get("href", "") if link_el is not None else ""
            permalink = re.sub(r"^https?://[^/]+", "", href)
            title = (entry.findtext("a:title", "", ATOM_NS) or "").strip()
            content_html = entry.findtext("a:content", "", ATOM_NS) or ""
            out.append({
                "id": pid,
                "url": href or f"https://www.reddit.com{permalink}",
                "permalink": permalink,
                "created": created.isoformat(),
                "title": title,
                "content": strip_html(content_html),
                "comments": [],
                "status": "pending",
            })
        # Reddit's RSS feeds don't reliably paginate with `after`; stop if a
        # page repeats already-seen posts or is short.
        if stop or not last_fullname or len(entries) < 25 or new_in_page == 0:
            break
        after = last_fullname
        time.sleep(6)
    return out


def fetch_comments_rss(post_id: str) -> list[str]:
    headers = {"User-Agent": USER_AGENT, "Accept": "application/atom+xml, application/xml"}
    url = f"https://www.reddit.com/r/{SUBREDDIT}/comments/{post_id}.rss?limit=200&depth=4"
    time.sleep(5)
    r = http_get_with_backoff(url, headers, retries=2)
    root = ET.fromstring(r.text)
    comments: list[str] = []
    for entry in root.findall("a:entry", ATOM_NS):
        raw_id = (entry.findtext("a:id", "", ATOM_NS) or "").strip()
        if not raw_id.startswith("t1_"):
            continue
        body = strip_html(entry.findtext("a:content", "", ATOM_NS) or "")
        if body and body not in ("[deleted]", "[removed]"):
            comments.append(body)
    return comments


# ── PullPush archive fallback mode ────────────────────────────────────────────

PULLPUSH_BASE = "https://api.pullpush.io/reddit/search"
PULLPUSH_HEADERS = {"User-Agent": USER_AGENT}


def pullpush_get(endpoint: str, params: dict, retries: int = 2, timeout: int = 20) -> list[dict]:
    url = f"{PULLPUSH_BASE}/{endpoint}/"
    last_err = None
    for attempt in range(retries):
        try:
            r = requests.get(url, params=params, headers=PULLPUSH_HEADERS, timeout=timeout)
        except requests.RequestException as e:
            last_err = e
            wait = 2 * (attempt + 1)
            print(f"  [PullPush] Network error on {endpoint}: {str(e)[:120]}. Retrying in {wait}s …")
            time.sleep(wait)
            continue
        if r.status_code == 200:
            return r.json().get("data", []) or []
        if r.status_code == 429:
            wait = 8 * (attempt + 1)
            print(f"  [PullPush] Rate limited — waiting {wait}s …")
            time.sleep(wait)
            continue
        last_err = RuntimeError(f"PullPush HTTP {r.status_code}: {r.text[:160]}")
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"PullPush request failed ({endpoint}): {last_err}")


def fetch_threads_from_pullpush_comments(cutoff: datetime.datetime, max_posts: int) -> list[dict]:
    """
    Fallback when PullPush's /submission endpoint times out:
    Pull recent comments from r/Vit, group them by link_id, and build thread
    records for counselling-related discussions.
    """
    threads: dict[str, dict] = {}
    before = None
    latest_ts = None
    for page in range(1, 5):
        params = {
            "subreddit": SUBREDDIT,
            "size": 100,
            "sort": "desc",
            "sort_type": "created_utc",
        }
        if before:
            params["before"] = before
        print(f"  [PullPush comments] Scanning page {page} …")
        data = pullpush_get("comment", params, retries=2, timeout=20)
        if not data:
            break
        oldest = None
        for c in data:
            ts_raw = c.get("created_utc")
            if ts_raw is None:
                continue
            ts = int(ts_raw)
            oldest = ts if oldest is None else min(oldest, ts)
            latest_ts = ts if latest_ts is None else max(latest_ts, ts)
            created = datetime.datetime.fromtimestamp(ts, tz=datetime.UTC)
            if created < cutoff:
                continue
            body = (c.get("body") or "").strip()
            if not body or body in ("[deleted]", "[removed]"):
                continue
            raw_link = str(c.get("link_id") or "")
            pid = raw_link.removeprefix("t3_")
            if not pid:
                continue
            permalink = str(c.get("permalink") or "")
            # Convert comment permalink -> post permalink
            post_perm = re.sub(r"/[^/]+/?$", "/", permalink) if permalink else f"/r/{SUBREDDIT}/comments/{pid}/"
            slug = ""
            m_slug = re.search(r"/comments/[^/]+/([^/]+)/", post_perm)
            if m_slug:
                slug = m_slug.group(1).replace("_", " ").strip().capitalize()
            if pid not in threads:
                threads[pid] = {
                    "id": pid,
                    "url": f"https://www.reddit.com{post_perm}",
                    "permalink": post_perm,
                    "created": created.isoformat(),
                    "title": slug or f"r/{SUBREDDIT} thread {pid}",
                    "content": "(reconstructed from PullPush comments)",
                    "comments": [],
                    "status": "done",
                }
            if body not in threads[pid]["comments"]:
                threads[pid]["comments"].append(body)
        if not oldest or (datetime.datetime.fromtimestamp(oldest, tz=datetime.UTC) < cutoff):
            break
        if len(threads) >= max_posts:
            break
        before = oldest
        time.sleep(0.5)

    if latest_ts is not None:
        latest_str = datetime.datetime.fromtimestamp(latest_ts, tz=datetime.UTC).strftime("%Y-%m-%d %H:%M UTC")
        print(f"  [PullPush] Latest indexed comment in r/{SUBREDDIT}: {latest_str}")
        if latest_ts < int(cutoff.timestamp()):
            print("  [PullPush] Archive lags behind your --hours cutoff; re-run with a larger --hours or add Reddit OAuth2 creds.")

    return list(threads.values())[:max_posts]


def fetch_posts_pullpush(cutoff: datetime.datetime, max_posts: int) -> list[dict]:
    try:
        out: list[dict] = []
        before = None
        page = 0
        while len(out) < max_posts:
            page += 1
            size = min(100, max_posts - len(out))
            params = {
                "subreddit": SUBREDDIT,
                "size": size,
                "sort": "desc",
                "sort_type": "created_utc",
                "after": int(cutoff.timestamp()),
            }
            if before:
                params["before"] = before
            print(f"  [PullPush] Listing page {page} …")
            data = pullpush_get("submission", params, retries=1, timeout=20)
            if not data:
                break
            added = 0
            oldest = None
            for p in data:
                created_utc = p.get("created_utc")
                if created_utc is None:
                    continue
                created = datetime.datetime.fromtimestamp(int(created_utc), tz=datetime.UTC)
                oldest = int(created_utc) if oldest is None else min(oldest, int(created_utc))
                if created < cutoff:
                    continue
                pid = p.get("id", "")
                if not pid:
                    continue
                permalink = p.get("permalink") or f"/r/{SUBREDDIT}/comments/{pid}/"
                out.append({
                    "id": pid,
                    "url": f"https://www.reddit.com{permalink}",
                    "permalink": permalink,
                    "created": created.isoformat(),
                    "title": (p.get("title") or "").strip(),
                    "content": (p.get("selftext") or "").strip(),
                    "comments": [],
                    "status": "pending",
                })
                added += 1
                if len(out) >= max_posts:
                    break
            if added == 0 or len(data) < size or not oldest:
                break
            before = oldest
            time.sleep(1)
        if out:
            return out
    except Exception as e:
        print(f"  [PullPush] Submission search unavailable ({str(e).splitlines()[0]}); trying comment index …")

    return fetch_threads_from_pullpush_comments(cutoff, max_posts)


def fetch_comments_pullpush(post_id: str) -> list[str]:
    data = pullpush_get("comment", {
        "link_id": post_id,
        "size": 100,
        "sort": "asc",
        "sort_type": "created_utc",
    })
    comments: list[str] = []
    for c in data:
        body = (c.get("body") or "").strip()
        if body and body not in ("[deleted]", "[removed]"):
            comments.append(body)
    return comments


# ── Main scrape flow ──────────────────────────────────────────────────────────

def scrape(
    hours: int,
    filter_relevant: bool,
    max_posts: int,
    forced_mode: str = "auto",
    dry_run: bool = False,
) -> list[dict]:
    cutoff = datetime.datetime.now(datetime.UTC) - datetime.timedelta(hours=hours)
    posts = json.load(open(POSTS_FILE, encoding="utf-8")) if os.path.exists(POSTS_FILE) else []
    existing_ids = {p["id"] for p in posts}

    token = None
    if forced_mode in ("auto", "oauth"):
        try:
            token = get_oauth_token()
        except Exception as e:
            print(f"  [OAuth] unavailable: {str(e).splitlines()[0]}")
            if forced_mode == "oauth":
                raise

    print(f"  Cutoff     : {cutoff.strftime('%Y-%m-%d %H:%M UTC')}")
    print(f"  Filter     : {'counselling keywords' if filter_relevant else 'disabled (--all)'}")
    print(f"  Dry run    : {'yes (no file writes)' if dry_run else 'no'}")
    print(f"  Checkpoint : {len(posts)} posts existing\n")

    if forced_mode == "pullpush":
        mode = "pullpush"
        print("  Mode       : PullPush archive")
        discovered = fetch_posts_pullpush(cutoff, max_posts)
    elif forced_mode == "rss":
        mode = "rss"
        print("  Mode       : RSS")
        discovered = fetch_posts_rss(cutoff, max_posts)
    elif token:
        mode = "OAuth2"
        print(f"  Mode       : {mode}")
        discovered = fetch_posts_oauth(token, cutoff, max_posts)
    elif read_env_var("REDDIT_CLIENT_ID") and read_env_var("REDDIT_CLIENT_SECRET"):
        mode = "rss"
        print("  Mode       : RSS fallback (OAuth failed)")
        try:
            discovered = fetch_posts_rss(cutoff, max_posts)
        except Exception as e:
            print(f"  RSS feed failed ({str(e).splitlines()[0]}). Falling back to PullPush archive API …")
            mode = "pullpush"
            discovered = fetch_posts_pullpush(cutoff, max_posts)
    else:
        print("  Mode       : RSS fallback")
        print("  Tip        : Add REDDIT_CLIENT_ID + REDDIT_CLIENT_SECRET to .env.local for fast reliable OAuth2 scraping.")
        try:
            discovered = fetch_posts_rss(cutoff, max_posts)
        except Exception as e:
            print(f"  RSS feed failed ({str(e).splitlines()[0]}). Falling back to PullPush archive API …")
            mode = "pullpush"
            discovered = fetch_posts_pullpush(cutoff, max_posts)

    if mode == "pullpush":
        print("  Note       : PullPush is an archival mirror and may lag behind live Reddit.")
    print()

    new_posts = []
    skipped_irrelevant = 0
    for p in discovered:
        if p["id"] in existing_ids:
            continue
        blob = f"{p['title']}\n{p['content']}\n" + "\n".join(p.get("comments", [])[:10])
        if filter_relevant and not COUNSELLING_KEYWORDS.search(blob):
            skipped_irrelevant += 1
            continue
        existing_ids.add(p["id"])
        new_posts.append(p)

    print(f"  Discovered {len(discovered)} posts/threads → {len(new_posts)} new relevant ({skipped_irrelevant} filtered out).")

    if dry_run:
        for p in new_posts[:5]:
            print(f"    [sample] {p['created'][:10]} | {p['title'][:65]} ({len(p.get('comments', []))} comments)")
        return posts

    if new_posts:
        posts = new_posts + posts
        with open(POSTS_FILE, "w", encoding="utf-8") as f:
            json.dump(posts, f, ensure_ascii=False, indent=2)

    pending = [p for p in posts if p.get("status") == "pending"]
    if pending:
        print(f"  Fetching comments for {len(pending)} pending posts …")
        for i, post in enumerate(pending, 1):
            print(f"    [{i}/{len(pending)}] {post['title'][:60]}")
            try:
                if mode == "OAuth2":
                    post["comments"] = fetch_comments_oauth(token, post["permalink"])
                elif mode == "rss":
                    try:
                        post["comments"] = fetch_comments_rss(post["id"])
                    except Exception as ce:
                        print(f"           RSS comments failed ({str(ce).splitlines()[0]}); trying PullPush …")
                        post["comments"] = fetch_comments_pullpush(post["id"])
                        mode = "pullpush"
                else:
                    post["comments"] = fetch_comments_pullpush(post["id"])
                post["status"] = "done"
                print(f"           → {len(post['comments'])} comments ✓")
            except Exception as e:
                print(f"           → ERROR: {str(e).splitlines()[0]}")
                if "HTTP 401" in str(e) or "HTTP 403" in str(e):
                    break

            with open(POSTS_FILE, "w", encoding="utf-8") as f:
                json.dump(posts, f, ensure_ascii=False, indent=2)

    return posts


def main():
    parser = argparse.ArgumentParser(
        description="STEP 1/4 — Scrape r/Vit (OAuth2 → RSS → PullPush fallback) and update vit_posts.json"
    )
    parser.add_argument("--hours", type=int, default=72, help="Look back N hours (default: 72)")
    parser.add_argument("--limit", type=int, default=150, help="Max posts to scan (default: 150)")
    parser.add_argument("--all", dest="all_posts", action="store_true", help="Disable counselling keyword filter")
    parser.add_argument("--mode", choices=["auto", "oauth", "rss", "pullpush"], default="auto", help="Force scraping backend")
    parser.add_argument("--dry-run", action="store_true", help="Preview results without modifying vit_posts.json")
    args = parser.parse_args()

    print("=" * 65)
    print(f"  ViTenant  •  Step 1/4: Reddit Scrape  •  last {args.hours}h  •  r/{SUBREDDIT}")
    print("=" * 65 + "\n")

    all_posts = scrape(
        args.hours,
        filter_relevant=not args.all_posts,
        max_posts=args.limit,
        forced_mode=args.mode,
        dry_run=args.dry_run,
    )
    done_posts = [p for p in all_posts if p.get("status") == "done"]

    print(f"\n  ✓ Scrape complete.")
    print(f"    Total posts in checkpoint : {len(all_posts)}")
    print(f"    Posts with comments done  : {len(done_posts)}")
    if not args.dry_run:
        print(f"    Checkpoint saved to       : scripts/vit_posts.json")


if __name__ == "__main__":
    main()
