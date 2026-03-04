"""
generate_batches.py  —  STEP 2/4
Generates a single gemini_prompt.txt from all pending posts in vit_posts.json.

  1. Run this script.
  2. Open https://gemini.google.com
  3. Paste the full contents of  scripts/batches/gemini_prompt.txt
  4. Copy Gemini's JSON array response.
  5. Save it as  scripts/batches/gemini_resp.json
  6. Run: python scripts/apply_batches.py [--push]
"""

import json, os

SCRIPTS   = os.path.dirname(os.path.abspath(__file__))
POSTS_F   = os.path.join(SCRIPTS, "vit_posts.json")
DONE_F    = os.path.join(SCRIPTS, "vit_pipeline_done.json")
PROMPT_F  = os.path.join(SCRIPTS, "gemini_prompt.txt")
BATCH_DIR = os.path.join(SCRIPTS, "batches")

posts    = json.load(open(POSTS_F, encoding="utf-8"))
done_ids = set(json.load(open(DONE_F, encoding="utf-8")))
system   = open(PROMPT_F, encoding="utf-8").read().strip()

# Only posts not yet processed
pending = [p for p in posts if p["id"] not in done_ids and p["status"] == "done"]
print(f"Pending posts: {len(pending)}")

if not pending:
    print("Nothing to do — all posts already processed.")
    raise SystemExit(0)

os.makedirs(BATCH_DIR, exist_ok=True)

def format_post(p):
    comments_text = "\n".join(f"  • {c[:200]}" for c in p["comments"][:20])
    return (
        f"POST URL: {p['url']}\n"
        f"TITLE: {p['title']}\n"
        f"BODY: {p['content'][:500]}\n"
        f"COMMENTS:\n{comments_text or '  (none)'}"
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
