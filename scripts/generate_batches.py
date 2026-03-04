"""
generate_batches.py
Generates gemini_batch_XX.txt files from vit_posts.json.
Paste each file into gemini.google.com → copy the JSON response → save as gemini_resp_XX.json
Then run: python scripts/apply_batches.py
"""

import json, os

SCRIPTS   = os.path.dirname(os.path.abspath(__file__))
POSTS_F   = os.path.join(SCRIPTS, "vit_posts.json")
DONE_F    = os.path.join(SCRIPTS, "vit_pipeline_done.json")
PROMPT_F  = os.path.join(SCRIPTS, "gemini_prompt.txt")
BATCH_DIR = os.path.join(SCRIPTS, "batches")
BATCH_SIZE = 40   # bigger batches = fewer files to paste

posts    = json.load(open(POSTS_F, encoding="utf-8"))
done_ids = set(json.load(open(DONE_F, encoding="utf-8")))
system   = open(PROMPT_F, encoding="utf-8").read().strip()

# Only posts not yet processed
pending = [p for p in posts if p["id"] not in done_ids and p["status"] == "done"]
print(f"Pending posts: {len(pending)}")

os.makedirs(BATCH_DIR, exist_ok=True)

def format_post(p):
    comments_text = "\n".join(f"  • {c[:200]}" for c in p["comments"][:20])
    return (
        f"POST URL: {p['url']}\n"
        f"TITLE: {p['title']}\n"
        f"BODY: {p['content'][:500]}\n"
        f"COMMENTS:\n{comments_text or '  (none)'}"
    )

batches = [pending[i:i+BATCH_SIZE] for i in range(0, len(pending), BATCH_SIZE)]
print(f"Batches: {len(batches)}  ({BATCH_SIZE} posts each)")

for idx, batch in enumerate(batches, 1):
    body     = "\n\n---\n\n".join(format_post(p) for p in batch)
    full_prompt = f"{system}\n\nExtract data from these Reddit posts:\n\n{body}"
    out_path    = os.path.join(BATCH_DIR, f"gemini_batch_{idx:02d}.txt")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(full_prompt)
    ids_path = os.path.join(BATCH_DIR, f"gemini_batch_{idx:02d}_ids.json")
    with open(ids_path, "w", encoding="utf-8") as f:
        json.dump([p["id"] for p in batch], f)
    print(f"  Wrote {out_path}  ({len(batch)} posts)")

print("\nDone! Paste each gemini_batch_XX.txt into https://gemini.google.com")
print("Save its response as batches/gemini_resp_XX.json, then run:")
print("  python scripts/apply_batches.py [--push]")
