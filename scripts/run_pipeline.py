"""
run_pipeline.py  —  One-shot VITenant data pipeline
=====================================================

Runs all 4 steps in a single interactive session:
  1. Scrape Reddit (auto_pipeline.py)
  2. Generate Gemini prompt (generate_batches.py)
  3. [YOU] Paste prompt into Gemini → save response as batches/gemini_resp.json
  4. Apply + retrain + push (apply_batches.py)

Usage:
  python scripts/run_pipeline.py [--hours 72] [--push] [--no-retrain]

  --hours N     Look back N hours for new Reddit posts (default: 72)
  --push        Git commit + push after successful retrain
  --no-retrain  Skip model retraining
"""

import argparse, os, subprocess, sys, time

SCRIPTS   = os.path.dirname(os.path.abspath(__file__))
BATCH_DIR = os.path.join(SCRIPTS, "batches")
PROMPT_F  = os.path.join(BATCH_DIR, "gemini_prompt.txt")
RESP_F    = os.path.join(BATCH_DIR, "gemini_resp.json")

DIVIDER = "─" * 60

def banner(step: int, title: str):
    print(f"\n{DIVIDER}")
    print(f"  STEP {step}/4 — {title}")
    print(DIVIDER)

def run(cmd: list[str], check=True) -> int:
    result = subprocess.run(cmd)
    if check and result.returncode != 0:
        print(f"\n✗ Command failed (exit {result.returncode}). Aborting pipeline.")
        sys.exit(result.returncode)
    return result.returncode

def main():
    parser = argparse.ArgumentParser(description="One-shot VITenant pipeline")
    parser.add_argument("--hours",      type=int, default=72,    help="Reddit lookback window in hours")
    parser.add_argument("--push",       action="store_true",     help="Git commit + push after retrain")
    parser.add_argument("--no-retrain", action="store_true",     help="Skip model retraining")
    args = parser.parse_args()

    # ── STEP 1: Scrape ────────────────────────────────────────────────────
    banner(1, "Scraping Reddit")
    run([sys.executable, os.path.join(SCRIPTS, "auto_pipeline.py"), "--hours", str(args.hours)])

    # ── STEP 2: Generate prompt ───────────────────────────────────────────
    banner(2, "Generating Gemini prompt")
    run([sys.executable, os.path.join(SCRIPTS, "generate_batches.py")])

    # Check how many pending posts ended up in the prompt
    ids_path = os.path.join(BATCH_DIR, "gemini_ids.json")
    pending = 0
    if os.path.exists(ids_path):
        import json
        pending = len(json.load(open(ids_path, encoding="utf-8")))

    if pending == 0:
        print("\nNo new posts to process — nothing to paste into Gemini.")
        print("Skipping to DB feedback + retrain …")
        # Write an empty response so apply_batches accepts it
        with open(RESP_F, "w") as f:
            f.write("[]")
    else:
        # ── STEP 3: Manual Gemini paste ───────────────────────────────────────
        banner(3, "Manual — Paste into Gemini")
        print(f"\n  {pending} posts are ready for extraction.")
        print(f"\n  1. Open this file in VS Code:")
        print(f"       {PROMPT_F}")
        print(f"  2. Select All (Ctrl+A) → Copy (Ctrl+C)")
        print(f"  3. Go to  https://gemini.google.com")
        print(f"  4. Paste (Ctrl+V) and send")
        print(f"  5. Copy the JSON array Gemini returns")
        print(f"  6. Save it as:")
        print(f"       {RESP_F}")

        while True:
            print()
            ans = input("  Done? Have you saved gemini_resp.json? [y/abort] ").strip().lower()
            if ans == "abort":
                print("Aborted.")
                sys.exit(0)
            if ans == "y":
                if os.path.exists(RESP_F):
                    size = os.path.getsize(RESP_F)
                    if size < 5:
                        print(f"  ✗ File looks empty ({size} bytes). Save the JSON response first.")
                        continue
                    print(f"  ✓ Found gemini_resp.json ({size:,} bytes)")
                    break
                else:
                    print(f"  ✗ File not found at expected path. Please save it and try again.")

    # ── STEP 4: Apply + retrain + push ───────────────────────────────────
    banner(4, "Applying responses + retraining")

    apply_cmd = [sys.executable, os.path.join(SCRIPTS, "apply_batches.py"), "--yes"]
    if args.push:
        apply_cmd.append("--push")
    if args.no_retrain:
        apply_cmd.append("--no-retrain")

    run(apply_cmd)

    print(f"\n{DIVIDER}")
    print("  Pipeline complete!")
    if not args.push:
        print("  Tip: re-run with --push to commit and deploy automatically.")
    print(DIVIDER)

if __name__ == "__main__":
    main()
