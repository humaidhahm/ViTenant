"""
restore_checkpoint.py  —  Roll back model to a saved checkpoint.

Usage:
  python scripts/restore_checkpoint.py                    # lists available checkpoints
  python scripts/restore_checkpoint.py 2026-03-04T14-20-56  # restores that checkpoint
"""

import os, shutil, sys

SCRIPTS     = os.path.dirname(os.path.abspath(__file__))
ROOT        = os.path.dirname(SCRIPTS)
CHECKPOINTS = os.path.join(SCRIPTS, "checkpoints")

FILES = {
    "predictions.json": os.path.join(ROOT, "public", "predictions.json"),
    "vit_dataset.csv":  os.path.join(SCRIPTS, "vit_dataset.csv"),
    "vit_feedback.json":os.path.join(SCRIPTS, "vit_feedback.json"),
    "train_model.py":   os.path.join(SCRIPTS, "train_model.py"),
}

checkpoints = sorted(os.listdir(CHECKPOINTS)) if os.path.exists(CHECKPOINTS) else []

if len(sys.argv) < 2 or sys.argv[1] in ("--list", "-l"):
    if not checkpoints:
        print("No checkpoints found.")
    else:
        print("Available checkpoints:")
        for c in checkpoints:
            print(f"  {c}")
    sys.exit(0)

target = sys.argv[1]
cp_dir = os.path.join(CHECKPOINTS, target)

if not os.path.isdir(cp_dir):
    print(f"Checkpoint not found: {target}")
    print("Run without arguments to list available checkpoints.")
    sys.exit(1)

print(f"Restoring checkpoint: {target}")
for fname, dest in FILES.items():
    src = os.path.join(cp_dir, fname)
    if os.path.exists(src):
        shutil.copy2(src, dest)
        print(f"  Restored {fname} → {dest}")
    else:
        print(f"  SKIP {fname} (not in checkpoint)")

print("\nDone. Run `git add public/predictions.json && git commit -m 'Rollback ...' && git push` if you want to push the restored model.")
