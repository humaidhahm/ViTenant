"""
Parse vit_posts.json → vit_dataset.csv

Extracts structured rows from free-form Reddit text:
  rank | gender | beds | ac | block | got_it

Rank handling:
  "62X"      → 625   (X = midpoint digit 5)
  "110X"     → 1105
  "230-250"  → 240   (range → midpoint)
  "1.6k"     → 1600

Block detection:
  Looks for capital block letters (A-Z) near hostel-related keywords.
  Known VIT hostel blocks: A B C D E F G H J K L M N P Q R S T U V W

Label (got_it):
  1 if comments contain "yes", "easily", "possible", "sure", "definitely"
  0 if comments contain "no", "not possible", "can't", "cannot", "nope", "impossible"
  -1 if unclear (row skipped for training)
"""

import json, re, csv, os

INPUT  = os.path.join(os.path.dirname(__file__), "vit_posts.json")
OUTPUT = os.path.join(os.path.dirname(__file__), "vit_dataset.csv")

# Known VIT hostel block letters (skip single letters that are pronouns / noise)
HOSTEL_BLOCKS = set("ABCDEFGHJKLMNPQRSTUV")  # no I (not used), no W/X/Y/Z typically

POS_SIGNALS = re.compile(
    r"\b(yes|easily|possible|sure|definitely|u can|you can|ya|yep|haan|"
    r"no problem|of course|obviously|100%|for sure)\b", re.I
)
NEG_SIGNALS = re.compile(
    r"\b(no\b|nope|not possible|can'?t|cannot|doubt|unlikely|won'?t|nahi|"
    r"naahi|imo no|impossible|very hard|very difficult)\b", re.I
)


# ── Rank Parsing ──────────────────────────────────────────────────────────────

def parse_rank(text: str) -> int | None:
    """Return the best rank estimate from a text string, or None."""

    # "1.6k" / "1.2k"
    m = re.search(r"(\d+\.?\d*)\s*k\b", text, re.I)
    if m:
        return int(float(m.group(1)) * 1000)

    # Range: "230-250" or "230 to 250"
    m = re.search(r"(\d{2,4})\s*[-–to]+\s*(\d{2,4})", text, re.I)
    if m:
        a, b = int(m.group(1)), int(m.group(2))
        if 1 <= a <= 9999 and 1 <= b <= 9999:
            return (a + b) // 2

    # "62X" → 625, "110X" → 1105, "47xx" → 4755  (each X replaced by 5)
    m = re.search(r"(\d{1,3})([Xx]+)\b", text)
    if m:
        return int(m.group(1) + "5" * len(m.group(2)))

    # Plain number in a plausible rank range (50–9999)
    numbers = re.findall(r"\b(\d{2,4})\b", text)
    for n in numbers:
        v = int(n)
        if 50 <= v <= 9999:
            return v

    return None


# ── Block Parsing ─────────────────────────────────────────────────────────────

def parse_blocks(text: str) -> list[str]:
    """
    Find hostel block letters mentioned in text.
    Matches patterns like: "T block", "block T", "K or L block", "M/T"
    """
    found = []

    # "X block" or "block X" patterns
    for m in re.finditer(r"\b([A-Z])\s*block\b|\bblock\s+([A-Z])\b", text, re.I):
        letter = (m.group(1) or m.group(2)).upper()
        if letter in HOSTEL_BLOCKS:
            found.append(letter)

    # "block (K or L)" or "(M/T)"
    for m in re.finditer(r"\b([A-Z])\s*(?:or|/)\s*([A-Z])\b", text, re.I):
        for letter in [m.group(1).upper(), m.group(2).upper()]:
            if letter in HOSTEL_BLOCKS:
                found.append(letter)

    # Deduplicate, preserve order
    seen = set()
    result = []
    for b in found:
        if b not in seen:
            seen.add(b)
            result.append(b)
    return result


# ── Other Features ────────────────────────────────────────────────────────────

def parse_beds(text: str) -> int | None:
    m = re.search(r"\b([2-6])\s*(?:bed|bedroom|bedded|sharing)\b", text, re.I)
    return int(m.group(1)) if m else None


def parse_ac(text: str) -> int | None:
    if re.search(r"\bnon.?ac\b", text, re.I):
        return 0
    if re.search(r"\bac\b|\ba\.c\b", text, re.I):
        return 1
    return None


def parse_gender(text: str) -> str | None:
    if re.search(r"\b(mh|men'?s hostel|boys hostel|male hostel)\b", text, re.I):
        return "M"
    if re.search(r"\b(lh|ladies hostel|girls hostel|female hostel|women'?s hostel)\b", text, re.I):
        return "F"
    return None


def label_from_comments(comments: list[str]) -> int:
    """1 = yes, 0 = no, -1 = unclear"""
    pos = neg = 0
    for c in comments:
        if POS_SIGNALS.search(c):
            pos += 1
        if NEG_SIGNALS.search(c):
            neg += 1
    if pos > 0 and neg == 0:
        return 1
    if neg > 0 and pos == 0:
        return 0
    return -1


# ── Main ──────────────────────────────────────────────────────────────────────

def parse():
    with open(INPUT, encoding="utf-8") as f:
        posts = json.load(f)

    rows = []
    skipped = []

    for p in posts:
        full_text = f"{p['title']} {p['content']}"

        rank   = parse_rank(full_text)
        blocks = parse_blocks(full_text)
        beds   = parse_beds(full_text)
        ac     = parse_ac(full_text)
        gender = parse_gender(full_text)
        label  = label_from_comments(p["comments"])

        # Must have at least rank + block to be useful
        if rank is None or not blocks:
            skipped.append({"reason": "no rank or block", "title": p["title"]})
            continue

        if label == -1:
            skipped.append({"reason": "unclear label", "title": p["title"]})

        for block in blocks:
            rows.append({
                "rank":   rank,
                "gender": gender or "?",
                "beds":   beds if beds is not None else "?",
                "ac":     ac if ac is not None else "?",
                "block":  block,
                "got_it": label,
                "source": p["url"],
            })

    # Write CSV
    fieldnames = ["rank", "gender", "beds", "ac", "block", "got_it", "source"]
    with open(OUTPUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(rows)

    print(f"Extracted {len(rows)} rows → {OUTPUT}")
    print(f"Skipped   {len(skipped)} posts\n")

    print("=== Extracted rows ===")
    for r in rows:
        got = {1: "YES", 0: "NO", -1: "?"}[r["got_it"]]
        print(f"  rank={r['rank']:>5}  gender={r['gender']}  beds={r['beds']}  "
              f"ac={r['ac']}  block={r['block']}  got_it={got}")

    print("\n=== Skipped ===")
    for s in skipped:
        print(f"  [{s['reason']}] {s['title'][:70]}")


if __name__ == "__main__":
    parse()
