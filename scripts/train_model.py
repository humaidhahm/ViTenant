"""
Train XGBoost on vit_dataset.csv -> export predictions.json to public/

v2 fixes:
  1. Remove duplicate rows
  2. Fix bad ac labels (NAC-only blocks C/E/F had ac=1)
  3. Fill missing ac correctly per block's known AC/NAC nature (not 0.5)
  4. Fill missing group with G3 (mode), not arbitrary 2.5
  5. Synthetic boundary anchors for single-class blocks (H,J,A)
  6. One-hot block encoding instead of ordinal integers (A<B<BX is meaningless)
  7. Domain-knowledge features: seat_count, fill_order, is_premium
  8. L2 regularization + min_child_weight to prevent overfitting on tiny groups
  9. G4 uses G1 prediction curves (zero G4 training rows, same early-slot priority)
 10. Gaussian sigma=5 (~50-rank window) for smoother curves
"""

import json, os, warnings, datetime
import pandas as pd
import numpy as np
from scipy.ndimage import gaussian_filter1d
from xgboost import XGBClassifier
from sklearn.model_selection import cross_val_score

try:
    import psycopg2
    HAS_DB = True
except ImportError:
    HAS_DB = False

warnings.filterwarnings("ignore")

CSV    = os.path.join(os.path.dirname(__file__), "vit_dataset.csv")
OUTPUT = os.path.join(os.path.dirname(__file__), "..", "public", "predictions.json")

# -- Block/room combos per hostel (from 2026 STR) -----------------------------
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

# -- Block metadata (domain knowledge from 2026 STR) --------------------------
BLOCK_SEATS = {
    "A": 430, "B": 200, "BX": 300, "C": 248, "D": 165, "DX": 359,
    "E": 450, "F": 1348, "G": 1042, "H": 873, "J": 873, "K": 1666,
    "L": 1689, "M": 1368, "MX": 54, "R": 1371, "T": 2200, "S": 600,
}

# Fill order: 1=fills fastest/most competitive, 8=fills last/easiest
BLOCK_FILL_ORDER_MH = {
    "T": 1, "L": 1, "R": 2, "G": 3, "H": 3, "J": 3, "D": 3,
    "M": 4, "K": 4, "MX": 4, "A": 5, "DX": 5,
    "BX": 6, "B": 6, "C": 7, "E": 7, "F": 8,
}
BLOCK_FILL_ORDER_LH = {
    "H": 1, "J": 1, "S": 2, "A": 3, "B": 3, "D": 4, "C": 5, "E": 6, "F": 7,
}

NAC_ONLY_BLOCKS_MH = {"C", "E", "F"}
AC_ONLY_BLOCKS_MH  = {"K", "M", "MX", "R", "T"}
PREMIUM_BLOCKS     = {"T", "L", "R", "S"}

GROUP_MAP  = {"G1": 1, "G2": 2, "G3": 3, "G4": 4}
RANK_STEP  = 1
RANK_RANGE = range(1, 9501, RANK_STEP)

# Post-hoc group decay exponents (applied as p^exp after rank-1 rescaling)
# Let XGBoost handle group differences via group_enc feature.
# Only apply mild corrections for G1/G4 priority slots; G2/G3 use 1.0 (neutral).
# G3 was 1.35 before — that was too aggressive and gave <30% at rank 1300
# even for easy blocks like F, which have good data showing positives there.
GROUP_EXPONENT = {"G1": 0.85, "G2": 1.0, "G3": 1.0, "G4": 0.75}


def get_block_meta(block, gender):
    seats  = float(BLOCK_SEATS.get(block, 500))
    fill   = float((BLOCK_FILL_ORDER_MH if gender == "M" else BLOCK_FILL_ORDER_LH).get(block, 5))
    premium = float(block in PREMIUM_BLOCKS)
    return seats, fill, premium


# -- Load crowd feedback from DB ---------------------------------------------

def load_feedback_rows():
    """
    Pull RoomDataSubmission rows from Postgres.
    Each "too_high" at rank R means got_it=0 is likely near R.
    Each "too_low"  at rank R means got_it=1 is likely near R.
    We convert each signal into FEEDBACK_WEIGHT synthetic rows spread
    over a ±RANK_SPREAD window around the submitted rank.
    """
    DATABASE_URL = os.environ.get("DATABASE_URL") or os.environ.get("DIRECT_URL")
    if not HAS_DB or not DATABASE_URL:
        print("  DB feedback       : skipped (no DATABASE_URL or psycopg2)")
        return []

    FEEDBACK_WEIGHT = 3   # how many synthetic rows per signal
    RANK_SPREAD     = 50  # ± rank window to spread signal over

    rows = []
    try:
        conn = psycopg2.connect(DATABASE_URL)
        cur  = conn.cursor()
        cur.execute("""
            SELECT rank, gender, "group", block, beds, ac, signal
            FROM   "RoomDataSubmission"
            WHERE  signal IN ('too_high', 'too_low')
        """)
        records = cur.fetchall()
        cur.close()
        conn.close()
    except Exception as e:
        print(f"  DB feedback       : error ({e})")
        return []

    GROUP_ENC = {"G1": 1, "G2": 2, "G3": 3, "G4": 4}
    for rank, gender, group, block, beds, ac, signal in records:
        got_it = 0 if signal == "too_high" else 1
        gender_enc = 1.0 if gender == "M" else 0.0
        group_enc  = float(GROUP_ENC.get(group, 3))
        # Spread across ±RANK_SPREAD in steps of RANK_SPREAD so we get FEEDBACK_WEIGHT rows
        step = max(1, RANK_SPREAD // FEEDBACK_WEIGHT)
        for i in range(FEEDBACK_WEIGHT):
            r = max(1, min(9500, rank - RANK_SPREAD + i * step))
            rows.append({
                "rank": r, "gender": gender, "gender_enc": gender_enc,
                "group": group, "group_enc": group_enc,
                "beds": float(beds), "ac": float(ac),
                "block": block, "got_it": got_it,
            })

    print(f"  DB feedback       : {len(records)} signals -> {len(rows)} synthetic rows")
    return rows


# -- Load & clean data --------------------------------------------------------

def load_data():
    df = pd.read_csv(CSV)
    df = df[df["got_it"].notna()].copy()
    df["got_it"] = df["got_it"].astype(int)

    print(f"  Raw labeled rows  : {len(df)}")

    # Drop rows missing rank or block (can't train without them)
    # Also drop rows with empty-string block (block='') — no signal, only noise
    df = df[df["rank"].notna() & df["block"].notna() & (df["block"].astype(str).str.strip() != "")].copy()

    # Remove exact duplicates
    before = len(df)
    df = df.drop_duplicates(subset=["rank", "gender", "group", "beds", "ac", "block"])
    print(f"  After dedup       : {len(df)} (removed {before - len(df)})")

    # Fix bad ac labels in NAC/AC-only MH blocks
    df.loc[(df["block"].isin(NAC_ONLY_BLOCKS_MH)) & (df["gender"] == "M"), "ac"] = 0.0
    df.loc[(df["block"].isin(AC_ONLY_BLOCKS_MH))  & (df["gender"] == "M"), "ac"] = 1.0

    # Fill missing ac per block's known nature
    def impute_ac(row):
        if pd.notna(row["ac"]):
            return float(row["ac"])
        b, g = row["block"], row["gender"]
        if g == "M":
            if b in AC_ONLY_BLOCKS_MH:  return 1.0
            if b in NAC_ONLY_BLOCKS_MH: return 0.0
        return 0.5
    df["ac"] = df.apply(impute_ac, axis=1)

    # Rows with no group tag: fill with G3 (mode — most Reddit posters are freshmen).
    # Gender encoding in the model separates MH/LH so female LH rows don't
    # contaminate MH G3 male predictions.
    df["group_enc"] = df["group"].map(GROUP_MAP).fillna(3.0)

    # Fill missing beds with 3 (median)
    df["beds"] = df["beds"].fillna(3.0)

    # Encode gender
    df["gender_enc"] = (df["gender"] == "M").astype(float)

    # Synthetic boundary anchors
    # H, J: only got_it=1 in data -> need negatives at high ranks
    # A (MH): only got_it=0 in data -> need positives at low ranks
    # Easy/unpopular blocks (C, E, F, B, BX): need positives at rank 1500-2500
    # to prevent the model cliff-dropping at ~rank 1100 due to K/L/M negatives.
    # These anchors encode the reality that low-demand blocks remain available
    # well into the higher-rank zone of G3.
    synthetic = []
    for block in ["H", "J"]:
        for rank_val in [2000, 3000, 4500]:
            synthetic.append({
                "rank": rank_val, "gender": "M", "gender_enc": 1.0,
                "group": "G3", "group_enc": 3.0,
                "beds": 1.0, "ac": 1.0, "block": block, "got_it": 0,
            })
    for rank_val in [150, 250, 400]:
        synthetic.append({
            "rank": rank_val, "gender": "M", "gender_enc": 1.0,
            "group": "G3", "group_enc": 3.0,
            "beds": 4.0, "ac": 1.0, "block": "A", "got_it": 1,
        })
    # Easy-block positives at rank 1500-2500: F (fill=8), C (fill=7), E (fill=7)
    # These blocks fill last per domain knowledge; even rank 2000+ G3 students get them.
    for block in ["F", "C", "E", "B", "BX"]:
        for rank_val in [1500, 2000, 2500]:
            beds = 2 if block in ("F", "C", "E") else 3
            synthetic.append({
                "rank": rank_val, "gender": "M", "gender_enc": 1.0,
                "group": "G3", "group_enc": 3.0,
                "beds": float(beds), "ac": 0.0, "block": block, "got_it": 1,
            })
    if synthetic:
        df = pd.concat([df, pd.DataFrame(synthetic)], ignore_index=True)
    print(f"  After synthetic   : {len(df)} (+{len(synthetic)} anchors)")

    # Load crowd feedback from DB and append as weighted rows
    feedback_rows = load_feedback_rows()
    if feedback_rows:
        df = pd.concat([df, pd.DataFrame(feedback_rows)], ignore_index=True)
        print(f"  After feedback    : {len(df)} total rows")

    # One-hot encode block
    all_blocks = sorted(set(list(MH_COMBOS.keys()) + list(LH_COMBOS.keys())))
    for b in all_blocks:
        df[f"blk_{b}"] = (df["block"] == b).astype(float)

    # Domain-knowledge features
    df["seats"]   = df.apply(lambda r: get_block_meta(r["block"], r["gender"])[0], axis=1)
    df["fill"]    = df.apply(lambda r: get_block_meta(r["block"], r["gender"])[1], axis=1)
    df["premium"] = df.apply(lambda r: get_block_meta(r["block"], r["gender"])[2], axis=1)

    return df, all_blocks


# -- Train --------------------------------------------------------------------

def train(df, all_blocks):
    block_cols = [f"blk_{b}" for b in all_blocks]
    base_feats = ["rank", "gender_enc", "group_enc", "beds", "ac",
                  "seats", "fill", "premium"]
    features   = base_feats + block_cols

    X = df[features]
    y = df["got_it"]

    # rank must be monotone decreasing; all other features unconstrained
    constraints = (-1,) + (0,) * (len(features) - 1)

    model = XGBClassifier(
        n_estimators=600,
        max_depth=5,
        learning_rate=0.015,
        subsample=0.8,
        colsample_bytree=0.7,
        min_child_weight=2,
        gamma=0.15,
        reg_lambda=4.0,
        scale_pos_weight=0.75,  # neg/pos ≈ 0.72 in dataset → near-balanced
        use_label_encoder=False,
        eval_metric="logloss",
        random_state=42,
        verbosity=0,
        monotone_constraints=constraints,
    )
    model.fit(X, y)

    cv_k = min(5, max(2, len(y) // 5))
    scores = cross_val_score(model, X, y, cv=cv_k, scoring="roc_auc")
    print(f"  Training rows     : {len(df)}")
    print(f"  Features          : {len(features)}")
    print(f"  CV AUC            : {scores.mean():.3f} +/- {scores.std():.3f}")

    return model, features


# -- Generate predictions -----------------------------------------------------

def generate_predictions(model, features, all_blocks):
    block_cols = [f"blk_{b}" for b in all_blocks]

    results = {"M": {}, "F": {}}
    combos_by_gender = {"M": MH_COMBOS, "F": LH_COMBOS}

    for gender_str, combos in combos_by_gender.items():
        gender_enc = 1.0 if gender_str == "M" else 0.0

        # G4: zero training rows -> use G1 curve (same early counselling slot)
        group_map_gen = {"G1": 1, "G2": 2, "G3": 3, "G4": 1}

        for group_str, group_val in group_map_gen.items():
            results[gender_str][group_str] = {}

            for block, room_types in combos.items():
                seats, fill, premium = get_block_meta(block, gender_str)
                blk_vec = {f"blk_{b}": float(b == block) for b in all_blocks}
                results[gender_str][group_str][block] = {}

                for beds, ac in room_types:
                    key = f"{beds}_{'AC' if ac == 1 else 'NAC'}"

                    rows = pd.DataFrame({
                        "rank":       list(RANK_RANGE),
                        "gender_enc": gender_enc,
                        "group_enc":  float(group_val),
                        "beds":       float(beds),
                        "ac":         float(ac),
                        "seats":      seats,
                        "fill":       fill,
                        "premium":    premium,
                        **blk_vec,
                    })[features]

                    probs = model.predict_proba(rows)[:, 1]

                    # sigma=80 with RANK_STEP=1 = 80-rank smoothing window.
                    # Wider window bridges 200-300 rank gaps in sparse data zones
                    # (e.g., rank 1000 positive signals → rank 1155 negatives).
                    probs = gaussian_filter1d(probs, sigma=80)
                    # Re-enforce strict monotone non-increasing
                    probs = np.minimum.accumulate(probs)

                    # Queue-physics decay: k = 0.0005 / fill_order
                    # Competitive blocks (fill=1 like T,L) decay fast: rank 250 → ~86%
                    # Easy blocks (fill=8 like F) decay slowly: rank 250 → ~96%
                    # Applied BEFORE rescaling so popular vs easy blocks differ in 1-400 zone
                    ranks_arr = np.array(list(RANK_RANGE), dtype=float)
                    k = 0.0005 / fill
                    queue_decay = np.exp(-k * ranks_arr)
                    probs = probs * queue_decay

                    # Domain anchor: rescale so rank 1 = 0.80
                    # (0.80 cap makes curves ~15pp stricter across all groups)
                    peak = probs[0]
                    if peak > 0:
                        probs = probs * (0.80 / peak)
                    probs = np.clip(probs, 0.0, 0.80)

                    # Group-specific decay: apply p^exp to differentiate batch sizes
                    # Preserves rank-1 ≈ 97% but steepens/flattens the drop-off
                    exp = GROUP_EXPONENT.get(group_str, 1.0)
                    if exp != 1.0:
                        probs = np.power(np.clip(probs, 0.0, 1.0), exp)
                    probs = np.clip(probs, 0.0, 0.80)

                    results[gender_str][group_str][block][key] = [
                        [rank, round(float(prob), 3)]
                        for rank, prob in zip(RANK_RANGE, probs)
                    ]

    return results


# -- Main ---------------------------------------------------------------------

def main():
    print("Loading & cleaning data ...")
    df, all_blocks = load_data()

    print("Training XGBoost ...")
    model, features = train(df, all_blocks)

    print("Generating predictions ...")
    predictions = generate_predictions(model, features, all_blocks)

    total = sum(
        len(pts)
        for g in predictions.values()
        for grp in g.values()
        for b in grp.values()
        for pts in b.values()
    )

    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    with open(OUTPUT, "w", encoding="utf-8") as f:
        output = {
            "_meta": {"trainedAt": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")},
            **predictions,
        }
        json.dump(output, f, separators=(",", ":"))

    size_kb = os.path.getsize(OUTPUT) / 1024
    print(f"\nDone.")
    print(f"  Prediction points : {total:,}")
    print(f"  Output            : {OUTPUT}")
    print(f"  File size         : {size_kb:.1f} KB")


if __name__ == "__main__":
    main()
