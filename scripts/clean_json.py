"""
Cleans LLM output into valid JSON.
Usage: python scripts/clean_json.py scripts/vit_labeled_gemini.json
       python scripts/clean_json.py scripts/vit_labeled_gpt.json
"""
import sys, re, json

path = sys.argv[1]

with open(path, encoding="utf-8") as f:
    raw = f.read()

# Strip markdown code fences (```json ... ``` or ``` ... ```)
raw = re.sub(r"^```[a-z]*\s*", "", raw.strip(), flags=re.MULTILINE)
raw = re.sub(r"```\s*$", "", raw.strip(), flags=re.MULTILINE)
raw = raw.strip()

# Find the JSON array (first [ to last ])
start = raw.find("[")
end   = raw.rfind("]") + 1
if start == -1 or end == 0:
    print("ERROR: Could not find a JSON array in the file.")
    sys.exit(1)

raw = raw[start:end]

try:
    data = json.loads(raw)
except json.JSONDecodeError as e:
    print(f"ERROR: Invalid JSON — {e}")
    sys.exit(1)

# Write back clean
with open(path, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print(f"OK — {len(data)} rows saved to {path}")
