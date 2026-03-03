"""
Merges vit_labeled_gemini.json + vit_labeled_gpt.json into vit_dataset.csv

Tiers:
  TIER 1 — both models agree on got_it (1 or 0)   → high confidence, keep
  TIER 2 — only one model has the row, got_it != null → medium confidence, keep
  TIER 3 — models disagree on got_it (one says 1, other says 0) → conflict, skip
  TIER 4 — got_it is null in all sources → no label, keep only if rank+block present

Output: scripts/vit_dataset.csv
"""

import json, csv, os
from collections import defaultdict

GEMINI = os.path.join(os.path.dirname(__file__), "vit_labeled_gemini.json")
GPT    = os.path.join(os.path.dirname(__file__), "vit_labeled_gpt.json")
OUTPUT = os.path.join(os.path.dirname(__file__), "vit_dataset.csv")


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def row_key(row):
    """
    Unique key for deduplication: url + sorted blocks + beds + ac.
    Rows about the same post+configuration are the same observation.
    """
    blocks = "+".join(sorted(row.get("blocks") or []))
    return (
        row.get("url", ""),
        blocks,
        str(row.get("beds", "")),
        str(row.get("ac", "")),
    )


def normalise(row):
    """Coerce types and fill missing optional fields."""
    return {
        "rank":   int(row["rank"]) if row.get("rank") is not None else None,
        "gender": row.get("gender"),
        "group":  row.get("group"),
        "beds":   int(row["beds"]) if row.get("beds") is not None else None,
        "ac":     int(row["ac"])   if row.get("ac")   is not None else None,
        "blocks": row.get("blocks") or [],
        "got_it": int(row["got_it"]) if row.get("got_it") is not None else None,
        "url":    row.get("url", ""),
    }


def merge():
    gemini_rows = [normalise(r) for r in load(GEMINI)]
    gpt_rows    = [normalise(r) for r in load(GPT)]

    # Index GPT rows by key for fast lookup
    gpt_index = defaultdict(list)
    for r in gpt_rows:
        gpt_index[row_key(r)].append(r)

    final   = []
    stats   = {"tier1": 0, "tier2_gemini": 0, "tier2_gpt": 0,
               "tier3_conflict": 0, "tier4_no_label": 0, "skipped": 0}

    seen_keys = set()

    for g_row in gemini_rows:
        key      = row_key(g_row)
        gpt_hits = gpt_index.get(key, [])

        if key in seen_keys:
            continue

        g_label = g_row["got_it"]

        if gpt_hits:
            p_label = gpt_hits[0]["got_it"]
            seen_keys.add(key)

            if g_label is not None and p_label is not None:
                if g_label == p_label:
                    # Tier 1 — full agreement
                    g_row["tier"] = 1
                    final.append(g_row)
                    stats["tier1"] += 1
                else:
                    # Tier 3 — conflict, skip
                    stats["tier3_conflict"] += 1
                    continue
            else:
                # One or both null — use whichever has a label
                g_row["got_it"] = g_label if g_label is not None else p_label
                g_row["tier"]   = 2
                final.append(g_row)
                stats["tier2_gemini"] += 1
        else:
            # Gemini-only row
            seen_keys.add(key)
            if g_label is not None:
                g_row["tier"] = 2
                final.append(g_row)
                stats["tier2_gemini"] += 1
            elif g_row["rank"] is not None and g_row["blocks"]:
                # Tier 4 — no label but has rank+block, keep for inference
                g_row["tier"] = 4
                final.append(g_row)
                stats["tier4_no_label"] += 1
            else:
                stats["skipped"] += 1

    # Add GPT-only rows not already seen
    for p_row in gpt_rows:
        key = row_key(p_row)
        if key in seen_keys:
            continue
        seen_keys.add(key)
        p_label = p_row["got_it"]
        if p_label is not None:
            p_row["tier"] = 2
            final.append(p_row)
            stats["tier2_gpt"] += 1
        elif p_row["rank"] is not None and p_row["blocks"]:
            p_row["tier"] = 4
            final.append(p_row)
            stats["tier4_no_label"] += 1
        else:
            stats["skipped"] += 1

    # ── Write CSV ─────────────────────────────────────────────────────────────
    # Expand blocks: one row per block (a post mentioning K+L becomes 2 rows)
    fieldnames = ["rank", "gender", "group", "beds", "ac", "block", "got_it", "tier", "url"]

    with open(OUTPUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        for row in final:
            blocks = row["blocks"] if row["blocks"] else [None]
            for block in blocks:
                w.writerow({
                    "rank":   row["rank"],
                    "gender": row["gender"],
                    "group":  row["group"],
                    "beds":   row["beds"],
                    "ac":     row["ac"],
                    "block":  block,
                    "got_it": row["got_it"],
                    "tier":   row["tier"],
                    "url":    row["url"],
                })

    csv_rows = sum(len(r["blocks"]) if r["blocks"] else 1 for r in final)

    print("=" * 50)
    print(f"  Gemini input      : {len(gemini_rows)} rows")
    print(f"  GPT input         : {len(gpt_rows)} rows")
    print("=" * 50)
    print(f"  Tier 1 (agreed)   : {stats['tier1']}")
    print(f"  Tier 2 (Gemini)   : {stats['tier2_gemini']}")
    print(f"  Tier 2 (GPT only) : {stats['tier2_gpt']}")
    print(f"  Tier 3 (conflict) : {stats['tier3_conflict']}  ← skipped")
    print(f"  Tier 4 (no label) : {stats['tier4_no_label']}")
    print(f"  Skipped (no data) : {stats['skipped']}")
    print("=" * 50)
    print(f"  CSV rows written  : {csv_rows}  →  {OUTPUT}")


if __name__ == "__main__":
    merge()
