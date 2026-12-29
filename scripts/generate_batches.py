"""
generate_batches.py  —  STEP 2/4
Filters pending counselling-related posts in vit_posts.json and writes
scripts/batches/gemini_prompt.txt + scripts/batches/gemini_ids.json.
"""

import json
import os
import re

SCRIPTS   = os.path.dirname(os.path.abspath(__file__))
POSTS_F   = os.path.join(SCRIPTS, "vit_posts.json")
DONE_F    = os.path.join(SCRIPTS, "vit_pipeline_done.json")
PROMPT_F  = os.path.join(SCRIPTS, "gemini_prompt.txt")
BATCH_DIR = os.path.join(SCRIPTS, "batches")

VIT_BLOCK_CODES = r"(?:BX|DX|MX|A|B|C|D|E|F|G|H|J|K|L|M|R|S|T)"
COUNSELLING_RE = re.compile(
    r"\b("
    r"hostel|counsell\w*|councill\w*|allot\w*|ncgpa|rank\w*|"
    r"room\w*|bed|beds|sharing|roommate|nac|non[- ]?ac|"
    r"mh|lh|g1|g2|g3|g4|group\s*[1-4]|"
    rf"{VIT_BLOCK_CODES}\s*block|block\s*{VIT_BLOCK_CODES}|"
    r"[12346]\s*(?:bed|b|sharing)?\s*(?:ac|nac)"
    r")\b",
    re.IGNORECASE,
)

posts    = json.load(open(POSTS_F, encoding="utf-8")) if os.path.exists(POSTS_F) else []
done_ids = set(json.load(open(DONE_F, encoding="utf-8"))) if os.path.exists(DONE_F) else set()
system   = open(PROMPT_F, encoding="utf-8").read().strip()

candidates = [p for p in posts if p.get("id") not in done_ids and p.get("status") == "done"]
pending = [
    p for p in candidates
    if COUNSELLING_RE.search(f"{p.get('title', '')}\n{p.get('content', '')}\n" + "\n".join(p.get("comments", [])[:10]))
]
print(f"Pending posts: {len(pending)} relevant ({len(candidates) - len(pending)} skipped as non-counselling)")

if not pending:
    print("Nothing to do — all relevant posts already processed.")
    os.makedirs(BATCH_DIR, exist_ok=True)
    with open(os.path.join(BATCH_DIR, "gemini_ids.json"), "w", encoding="utf-8") as f:
        json.dump([], f)
    raise SystemExit(0)

os.makedirs(BATCH_DIR, exist_ok=True)


def format_post(p):
    comments = [c.strip() for c in p.get("comments", []) if c and c.strip()]
    comments_text = "\n".join(f"  • {c[:350]}" for c in comments[:40])
    return (
        f"POST URL: {p['url']}\n"
        f"TITLE: {p['title']}\n"
        f"BODY: {p.get('content', '')[:800]}\n"
        f"COMMENTS ({len(comments)}):\n{comments_text or '  (none)'}"
    )


body        = "\n\n---\n\n".join(format_post(p) for p in pending)
full_prompt = f"{system}\n\nExtract data from these Reddit posts:\n\n{body}"

prompt_path = os.path.join(BATCH_DIR, "gemini_prompt.txt")
ids_path    = os.path.join(BATCH_DIR, "gemini_ids.json")

with open(prompt_path, "w", encoding="utf-8") as f:
    f.write(full_prompt)
with open(ids_path, "w", encoding="utf-8") as f:
    json.dump([p["id"] for p in pending], f)

print(f"  Wrote {prompt_path}  ({len(pending)} posts)")
print(f"  Wrote {ids_path}")
print("\nNEXT STEPS:")
print("  1. Open https://gemini.google.com")
print("  2. Paste the full contents of  scripts/batches/gemini_prompt.txt")
print("  3. Copy Gemini's JSON array response")
print("  4. Save it as  scripts/batches/gemini_resp.json")
print("  5. Run: python scripts/apply_batches.py [--push]")
