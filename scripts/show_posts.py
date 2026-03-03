import json

with open("scripts/vit_posts.json", encoding="utf-8") as f:
    posts = json.load(f)

for i, p in enumerate(posts):
    print(f"\n{'='*60}")
    print(f"{i+1}. {p['title']}")
    print(f"{'='*60}")
    print(f"URL     : {p['url']}")
    print(f"Created : {p['created']}")
    print(f"Content : {p['content'] if p['content'] else '(none)'}")
    print(f"Comments ({len(p['comments'])}):")
    for c in p["comments"]:
        print(f"  • {c}")
