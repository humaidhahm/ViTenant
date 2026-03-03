"""
Train XGBoost on vit_dataset.csv → export predictions.json to public/

predictions.json structure:
{
  "M": {
    "T": {
      "4_AC": [[rank, probability], ...],
      "3_AC": [[rank, probability], ...],
      ...
    },
    ...
  },
  "F": { ... }
}

Ranks are sampled every 10 from 1–9500.
Frontend looks up nearest rank and reads probability.
"""

import json, os, warnings
import pandas as pd
import numpy as np
from scipy.ndimage import gaussian_filter1d
from xgboost import XGBClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import cross_val_score

warnings.filterwarnings("ignore")

CSV     = os.path.join(os.path.dirname(__file__), "vit_dataset.csv")
OUTPUT  = os.path.join(os.path.dirname(__file__), "..", "public", "predictions.json")

# ── Valid block/room combinations per hostel (from 2026 STR) ─────────────────
# Format: { block: [(beds, ac), ...] }   ac: 1=AC, 0=NAC

MH_COMBOS = {
    "A":  [(2,1),(2,0),(4,1),(4,0),(6,1)],
    "B":  [(3,1),(3,0)],
    "BX": [(4,1),(4,0),(6,1),(6,0)],
    "C":  [(2,0),(4,0)],
    "D":  [(1,1),(1,0)],
    "DX": [(3,1),(3,0),(4,1),(4,0)],
    "E":  [(2,0)],
    "F":  [(2,0),(4,0),(6,0)],
    "G":  [(1,1),(1,0),(4,1),(4,0)],
    "H":  [(1,1),(1,0),(3,0)],
    "J":  [(1,1),(1,0),(3,0)],
    "K":  [(4,1),(6,1)],
    "L":  [(1,1),(2,1),(2,0),(3,1),(4,1),(4,0),(6,1)],
    "M":  [(2,1),(3,1),(6,1)],
    "MX": [(6,1)],
    "R":  [(2,1),(3,1),(4,1)],
    "T":  [(2,1),(3,1),(4,1)],
}

LH_COMBOS = {
    "A":  [(2,1),(2,0),(3,1),(3,0),(4,1),(4,0)],
    "B":  [(2,1),(2,0),(3,1),(3,0)],
    "C":  [(2,0),(4,0)],
    "D":  [(1,1),(1,0),(2,1),(2,0)],
    "E":  [(2,0),(3,0),(4,0)],
    "F":  [(2,0),(3,0),(4,0)],
    "H":  [(2,1),(3,1),(4,1)],
    "J":  [(2,1),(3,1),(4,1)],
    "S":  [(2,1),(3,1),(4,1)],
}

GROUP_MAP = {"G1": 1, "G2": 2, "G3": 3, "G4": 4}
RANK_STEP = 10
RANK_RANGE = range(1, 9501, RANK_STEP)


# ── Load & prepare data ───────────────────────────────────────────────────────

def load_data():
    df = pd.read_csv(CSV)

    # Only labeled rows
    df = df[df["got_it"].notna()].copy()
    df["got_it"] = df["got_it"].astype(int)

    # Encode gender
    df["gender_enc"] = (df["gender"] == "M").astype(int)  # M=1, F=0

    # Encode group
    df["group_enc"] = df["group"].map(GROUP_MAP).fillna(2.5)  # median if unknown

    # Encode block
    all_blocks = sorted(set(list(MH_COMBOS.keys()) + list(LH_COMBOS.keys())))
    block_enc  = {b: i for i, b in enumerate(all_blocks)}
    df["block_enc"] = df["block"].map(block_enc).fillna(-1)

    # Fill missing optional fields with medians
    df["beds"] = df["beds"].fillna(df["beds"].median())
    df["ac"]   = df["ac"].fillna(0.5)

    df = df[df["block_enc"] >= 0].copy()

    return df, block_enc


# ── Train ─────────────────────────────────────────────────────────────────────

def train(df):
    features = ["rank", "gender_enc", "group_enc", "beds", "ac", "block_enc"]
    X = df[features]
    y = df["got_it"]

    model = XGBClassifier(
        n_estimators=200,
        max_depth=4,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        use_label_encoder=False,
        eval_metric="logloss",
        random_state=42,
        verbosity=0,
        # rank must be monotone decreasing: higher rank = lower probability
        # features order: rank, gender_enc, group_enc, beds, ac, block_enc
        monotone_constraints=(-1, 0, 0, 0, 0, 0),
    )
    model.fit(X, y)

    # Cross-val score
    scores = cross_val_score(model, X, y, cv=min(5, len(y)//5 or 2), scoring="roc_auc")
    print(f"  Training rows : {len(df)}")
    print(f"  CV AUC        : {scores.mean():.3f} ± {scores.std():.3f}")

    return model


# ── Generate predictions ──────────────────────────────────────────────────────

def generate_predictions(model, block_enc):
    predictions = {"M": {}, "F": {}}

    combos_by_gender = {"M": MH_COMBOS, "F": LH_COMBOS}

    for gender_str, combos in combos_by_gender.items():
        gender_enc = 1 if gender_str == "M" else 0

        for group_str, group_val in GROUP_MAP.items():
            predictions[gender_str][group_str] = {}

            for block, room_types in combos.items():
                if block not in block_enc:
                    continue
                b_enc = block_enc[block]
                predictions[gender_str][group_str][block] = {}

                for beds, ac in room_types:
                    key = f"{beds}_{'AC' if ac == 1 else 'NAC'}"

                    rows = pd.DataFrame({
                        "rank":       list(RANK_RANGE),
                        "gender_enc": gender_enc,
                        "group_enc":  float(group_val),
                        "beds":       float(beds),
                        "ac":         float(ac),
                        "block_enc":  float(b_enc),
                    })

                    probs = model.predict_proba(rows)[:, 1]

                    # Smooth out XGBoost step-function artifacts
                    # sigma=3 ≈ 30-rank window; then re-enforce monotone non-increasing
                    probs = gaussian_filter1d(probs, sigma=3)
                    probs = np.minimum.accumulate(probs)  # isotonic non-increasing
                    probs = np.clip(probs, 0.0, 1.0)

                    predictions[gender_str][group_str][block][key] = [
                        [rank, round(float(prob), 3)]
                        for rank, prob in zip(RANK_RANGE, probs)
                    ]

    return predictions


# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    print("Loading data …")
    df, block_enc = load_data()

    print("Training XGBoost …")
    model = train(df)

    print("Generating predictions …")
    predictions = generate_predictions(model, block_enc)

    # Count total data points
    total = sum(
        len(pts)
        for g in predictions.values()
        for grp in g.values()
        for b in grp.values()
        for pts in b.values()
    )

    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    with open(OUTPUT, "w", encoding="utf-8") as f:
        import datetime
        output = {"_meta": {"trainedAt": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")}, **predictions}
        json.dump(output, f, separators=(",", ":"))  # compact

    size_kb = os.path.getsize(OUTPUT) / 1024
    print(f"\nDone.")
    print(f"  Prediction points : {total:,}")
    print(f"  Output            : {OUTPUT}")
    print(f"  File size         : {size_kb:.1f} KB")


if __name__ == "__main__":
    main()
