"""
Train XGBoost + HistGradientBoosting ensemble on vit_dataset.csv -> export predictions.json to public/

v4 improvements:
  1. Lower XGBoost regularization (gamma=0, reg_lambda=0.1, reg_alpha=0) with
     600 trees — validated on repeated 5-fold CV (+~2pp accuracy, better Brier/logloss).
  2. Blends XGBoost 50/50 with sklearn HistGradientBoosting for more stable,
     better-calibrated probabilities.
  3. Reports repeated (5x5-fold) stratified CV mean +/- std instead of a single split.

v3 fixes:
  1. Removed the broken 0.80 hard cap so rank 1 reflects true ~97-99% availability
     using a smooth low-rank anchor blend (no mid-range distortion).
  2. Proper sample weighting by data tier:
       - Tier 0 (CounsellingHelper2027 actual allotments): 0.30 (positive-only, no group tag)
       - Tier 1 (Reddit explicit outcomes):               2.00
       - Tier 2 (Reddit consensus replies):               1.20
       - Tier 3 (RoomDataSubmission crowd feedback):      0.35 * burst_dampening
  3. Validates (gender, block, beds, ac) against known MH/LH room combos.
  4. Deduplicates Tier 3 feedback by majority vote (drops exact ties) and
     filters obvious low-rank too_high spam (rank <= 20, got_it == 0).
  5. Burst dampening so one user clicking 20+ rooms at the same rank cannot
     hijack predictions.
  6. Adds log1p(rank) feature with monotone decreasing constraints on both
     rank and log_rank.
  7. High-rank negative boundary anchors for competitive blocks so curves decay
     realistically to ~0% instead of plateauing at 30-40%.
  8. Reports 5-fold Stratified CV AUC / LogLoss / Brier / Accuracy evaluated on
     held-out Reddit ground truth (Tiers 1 & 2).
"""

import datetime
import json
import os
import warnings

import numpy as np
import pandas as pd
from scipy.ndimage import gaussian_filter1d
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import accuracy_score, brier_score_loss, log_loss, roc_auc_score
from sklearn.model_selection import StratifiedKFold
from xgboost import XGBClassifier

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

COMBOS_BY_GENDER = {"M": MH_COMBOS, "F": LH_COMBOS}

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
NAC_ONLY_BLOCKS_LH = {"C", "E", "F"}
AC_ONLY_BLOCKS_LH  = {"H", "J", "S"}
PREMIUM_BLOCKS     = {"T", "L", "R", "S"}

GROUP_MAP  = {"G1": 1, "G2": 2, "G3": 3, "G4": 4}
RANK_STEP  = 1
RANK_RANGE = range(1, 9501, RANK_STEP)

# Mild group adjustments (G4 mirrors G1 since there are virtually no G4 rows)
GROUP_EXPONENT = {"G1": 0.90, "G2": 1.00, "G3": 1.00, "G4": 0.85}

# Tier weights (tuned by 5-fold CV on held-out Reddit ground truth)
TIER_WEIGHTS = {
    0: 0.30,  # CounsellingHelper2027Submission (positive-only, no group tag)
    1: 2.00,  # Reddit explicit outcome
    2: 1.20,  # Reddit consensus reply
    3: 0.35,  # RoomDataSubmission crowd feedback (multiplied by burst dampening)
}

ALL_BLOCKS = sorted(set(list(MH_COMBOS.keys()) + list(LH_COMBOS.keys())))


def get_block_meta(block: str, gender: str):
    seats   = float(BLOCK_SEATS.get(block, 500))
    fill    = float((BLOCK_FILL_ORDER_MH if gender == "M" else BLOCK_FILL_ORDER_LH).get(block, 5))
    premium = float(block in PREMIUM_BLOCKS)
    return seats, fill, premium


def is_valid_combo(gender: str, block: str, beds, ac) -> bool:
    if pd.isna(beds) or pd.isna(ac):
        return True  # allow Reddit rows missing beds/ac; imputed later
    try:
        return (int(beds), int(ac)) in COMBOS_BY_GENDER.get(gender, {}).get(block, [])
    except (ValueError, TypeError):
        return False


def impute_ac(row):
    if pd.notna(row["ac"]):
        return float(row["ac"])
    b, g = row["block"], row["gender"]
    if g == "M":
        if b in AC_ONLY_BLOCKS_MH:  return 1.0
        if b in NAC_ONLY_BLOCKS_MH: return 0.0
    else:
        if b in AC_ONLY_BLOCKS_LH:  return 1.0
        if b in NAC_ONLY_BLOCKS_LH: return 0.0
    return 0.5


def featurize(df: pd.DataFrame):
    d = df.copy()
    d["ac"] = d.apply(impute_ac, axis=1)
    d["beds"] = d["beds"].fillna(3.0).astype(float)
    d["group_enc"] = d["group"].map(GROUP_MAP).fillna(3.0).astype(float)
    d["gender_enc"] = (d["gender"] == "M").astype(float)
    d["rank"] = d["rank"].astype(float)
    d["log_rank"] = np.log1p(d["rank"])
    d["seats"] = d.apply(lambda r: get_block_meta(r["block"], r["gender"])[0], axis=1)
    d["fill"] = d.apply(lambda r: get_block_meta(r["block"], r["gender"])[1], axis=1)
    d["premium"] = d["block"].isin(PREMIUM_BLOCKS).astype(float)
    for b in ALL_BLOCKS:
        d[f"blk_{b}"] = (d["block"] == b).astype(float)

    base_feats = [
        "rank", "log_rank", "gender_enc", "group_enc",
        "beds", "ac", "seats", "fill", "premium",
    ]
    features = base_feats + [f"blk_{b}" for b in ALL_BLOCKS]
    return d[features], features


def build_synthetic_anchors() -> pd.DataFrame:
    """Physically grounded tail/boundary anchors for sparse extremes."""
    rows = []

    # High-rank negatives so curves decay toward 0% rather than plateauing
    for block in ["T", "L", "R"]:
        for beds in [2, 3, 4]:
            if (beds, 1) not in MH_COMBOS[block]:
                continue
            for rank_val in [3500, 5500, 8000]:
                rows.append({
                    "rank": rank_val, "gender": "M", "group": "G3",
                    "beds": float(beds), "ac": 1.0, "block": block,
                    "got_it": 0, "weight": 0.45,
                })
    for block in ["M", "K", "A", "DX", "H", "J", "D", "G"]:
        for (beds, ac) in MH_COMBOS[block]:
            for rank_val in [5500, 8500]:
                rows.append({
                    "rank": rank_val, "gender": "M", "group": "G3",
                    "beds": float(beds), "ac": float(ac), "block": block,
                    "got_it": 0, "weight": 0.30,
                })

    # Easy MH NAC blocks remain accessible deeper into G3
    for block in ["F", "C", "E"]:
        for rank_val in [1800, 2600]:
            rows.append({
                "rank": rank_val, "gender": "M", "group": "G3",
                "beds": 2.0, "ac": 0.0, "block": block,
                "got_it": 1, "weight": 0.35,
            })

    # LH high-rank negatives (sparse female sample in crowd data)
    for block in ["H", "J", "S"]:
        for (beds, ac) in LH_COMBOS[block]:
            for rank_val in [3500, 6000]:
                rows.append({
                    "rank": rank_val, "gender": "F", "group": "G3",
                    "beds": float(beds), "ac": float(ac), "block": block,
                    "got_it": 0, "weight": 0.30,
                })
    for block in ["F", "E", "C"]:
        for rank_val in [1500, 2500]:
            rows.append({
                "rank": rank_val, "gender": "F", "group": "G3",
                "beds": 4.0, "ac": 0.0, "block": block,
                "got_it": 1, "weight": 0.30,
            })

    return pd.DataFrame(rows)


def load_data():
    df = pd.read_csv(CSV)
    df = df[df["got_it"].notna() & df["rank"].notna() & df["block"].notna()].copy()
    df["block"] = df["block"].astype(str).str.upper().str.strip()
    df = df[df["block"] != ""].copy()
    df["gender"] = df["gender"].fillna("M").astype(str).str.upper().str.strip()
    df["got_it"] = df["got_it"].astype(int)
    df["tier"] = df["tier"].fillna(2).astype(int)
    df["url"] = df["url"].fillna("").astype(str)

    # Fix known AC/NAC-only block labels
    df.loc[(df["block"].isin(NAC_ONLY_BLOCKS_MH)) & (df["gender"] == "M"), "ac"] = 0.0
    df.loc[(df["block"].isin(AC_ONLY_BLOCKS_MH))  & (df["gender"] == "M"), "ac"] = 1.0
    df.loc[(df["block"].isin(NAC_ONLY_BLOCKS_LH)) & (df["gender"] == "F"), "ac"] = 0.0
    df.loc[(df["block"].isin(AC_ONLY_BLOCKS_LH))  & (df["gender"] == "F"), "ac"] = 1.0

    # Separate sources for clean deduplication and weighting
    reddit = df[(~df["url"].str.startswith("db:")) & (~df["url"].str.startswith("helper:"))].copy()
    reddit = reddit.drop_duplicates(subset=["rank", "gender", "group", "beds", "ac", "block", "got_it"])
    reddit["weight"] = reddit["tier"].map(lambda t: TIER_WEIGHTS.get(t, 1.2))

    helper = df[df["url"].str.startswith("helper:") | (df["tier"] == 0)].copy()
    if len(helper) > 0:
        helper = helper[helper.apply(lambda r: is_valid_combo(r["gender"], r["block"], r["beds"], r["ac"]), axis=1)]
        helper = helper[~((helper["block"] == "T") & (helper["beds"] == 4) & (helper["rank"] > 2500))].copy()
        helper = helper.drop_duplicates(subset=["rank", "gender", "beds", "ac", "block"])
        helper["weight"] = TIER_WEIGHTS[0]
    else:
        helper["weight"] = []

    feedback = df[df["url"].str.startswith("db:") | (df["tier"] == 3)].copy()
    feedback = feedback[feedback.apply(lambda r: is_valid_combo(r["gender"], r["block"], r["beds"], r["ac"]), axis=1)]
    # Remove obvious rank <= 20 too_high troll/spam clicks
    feedback = feedback[~((feedback["rank"] <= 20) & (feedback["got_it"] == 0))].copy()
    if len(feedback) > 0:
        agg = (
            feedback.groupby(["rank", "gender", "group", "block", "beds", "ac"], dropna=False)["got_it"]
            .agg(["mean", "count"])
            .reset_index()
        )
        agg = agg[agg["mean"] != 0.5].copy()
        agg["got_it"] = (agg["mean"] > 0.5).astype(int)
        # Burst dampening: cap total weight contribution per (rank, gender, group)
        burst = agg.groupby(["rank", "gender", "group"], dropna=False)["count"].transform("sum")
        agg["weight"] = TIER_WEIGHTS[3] * np.minimum(1.0, 3.0 / burst)
        agg["tier"] = 3
        feedback = agg
    else:
        feedback["weight"] = []

    print(f"  Reddit rows       : {len(reddit)} (pos={(reddit['got_it']==1).sum()}, neg={(reddit['got_it']==0).sum()})")
    print(f"  Helper 2027 rows  : {len(helper)} (all actual allotments)")
    print(f"  Cleaned DB rows   : {len(feedback)} (pos={(feedback['got_it']==1).sum()}, neg={(feedback['got_it']==0).sum()})")

    anchors = build_synthetic_anchors()
    print(f"  Boundary anchors  : {len(anchors)}")

    return reddit, helper, feedback, anchors


def make_xgb(features):
    # rank & log_rank must be monotone decreasing
    constraints = (-1, -1) + (0,) * (len(features) - 2)
    return XGBClassifier(
        n_estimators=600,
        max_depth=4,
        learning_rate=0.02,
        subsample=0.8,
        colsample_bytree=0.75,
        min_child_weight=3,
        gamma=0.0,
        reg_lambda=0.1,
        reg_alpha=0.0,
        eval_metric="logloss",
        random_state=42,
        verbosity=0,
        monotone_constraints=constraints,
    )


def make_hgb(features):
    constraints = [-1, -1] + [0] * (len(features) - 2)
    return HistGradientBoostingClassifier(
        max_iter=200,
        learning_rate=0.05,
        max_leaf_nodes=15,
        min_samples_leaf=10,
        l2_regularization=1.0,
        monotonic_cst=constraints,
        random_state=42,
    )


def fit_model(X, y, w, features):
    xgb = make_xgb(features)
    xgb.fit(X, y, sample_weight=w)
    hgb = make_hgb(features)
    hgb.fit(X, y, sample_weight=w)
    return {"xgb": xgb, "hgb": hgb}


def predict_proba(ensemble, X):
    p = 0.5 * ensemble["xgb"].predict_proba(X)[:, 1] + 0.5 * ensemble["hgb"].predict_proba(X)[:, 1]
    return np.clip(p, 1e-4, 1 - 1e-4)


def evaluate_cv(reddit, helper, feedback, repeats=5):
    """Repeated 5-fold stratified CV on held-out Reddit ground truth."""
    rX, features = featurize(reddit)
    ry = reddit["got_it"].values
    rw = reddit["weight"].values

    aux_parts = [p for p in (helper, feedback) if len(p) > 0]
    if aux_parts:
        aux = pd.concat(aux_parts, ignore_index=True)
        aX, _ = featurize(aux)
        ay = aux["got_it"].values
        aw = aux["weight"].values
    else:
        aX, ay, aw = None, None, None

    repeat_metrics = []
    for seed in range(repeats):
        skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=seed)
        aucs, lls, briers, accs = [], [], [], []
        for tr, va in skf.split(rX, ry):
            if aX is not None:
                X_tr = pd.concat([rX.iloc[tr], aX], ignore_index=True)
                y_tr = np.concatenate([ry[tr], ay])
                w_tr = np.concatenate([rw[tr], aw])
            else:
                X_tr, y_tr, w_tr = rX.iloc[tr], ry[tr], rw[tr]

            model = fit_model(X_tr, y_tr, w_tr, features)
            p = predict_proba(model, rX.iloc[va])
            yv = ry[va]
            aucs.append(roc_auc_score(yv, p))
            lls.append(log_loss(yv, p))
            briers.append(brier_score_loss(yv, p))
            accs.append(accuracy_score(yv, p >= 0.5))
        repeat_metrics.append([np.mean(aucs), np.mean(lls), np.mean(briers), np.mean(accs)])

    m = np.array(repeat_metrics)
    print(
        f"  CV (Reddit gold, {repeats}x5-fold): "
        f"AUC={m[:,0].mean():.3f} +/- {m[:,0].std():.3f} | "
        f"LL={m[:,1].mean():.3f} | Brier={m[:,2].mean():.3f} | "
        f"Acc={m[:,3].mean():.3f} +/- {m[:,3].std():.3f}"
    )


def train_full(reddit, helper, feedback, anchors):
    cols = ["rank", "gender", "group", "beds", "ac", "block", "got_it", "weight"]
    parts = [p[cols] for p in (reddit, helper, feedback, anchors) if len(p) > 0]
    full = pd.concat(parts, ignore_index=True)

    X, features = featurize(full)
    y = full["got_it"].values
    w = full["weight"].values

    model = fit_model(X, y, w, features)
    print(f"  Full train rows   : {len(full)} | Features: {len(features)}")
    return model, features


def generate_predictions(model, features):
    results = {"M": {}, "F": {}}
    ranks_arr = np.array(list(RANK_RANGE), dtype=float)
    log_ranks = np.log1p(ranks_arr)

    # Smooth low-rank physical prior: rank 1 starts at ~97-99% (never capped at 80%),
    # blending smoothly into the pure calibrated XGBoost probability by rank ~300.
    for gender_str, combos in COMBOS_BY_GENDER.items():
        gender_enc = 1.0 if gender_str == "M" else 0.0
        group_map_gen = {"G1": 1, "G2": 2, "G3": 3, "G4": 1}

        for group_str, group_val in group_map_gen.items():
            results[gender_str][group_str] = {}
            exp = GROUP_EXPONENT.get(group_str, 1.0)

            for block, room_types in combos.items():
                seats, fill, premium = get_block_meta(block, gender_str)
                blk_vec = {f"blk_{b}": float(b == block) for b in ALL_BLOCKS}
                results[gender_str][group_str][block] = {}

                # Easy blocks sit slightly closer to 99% at rank 1; competitive ~97-98%
                rank1_anchor = min(0.99, 0.965 + 0.003 * fill)
                # Blend decays faster for ultra-competitive blocks, slower for easy blocks
                tau = 65.0 + 18.0 * fill
                alpha = np.exp(-ranks_arr / tau)

                for beds, ac in room_types:
                    key = f"{beds}_{'AC' if ac == 1 else 'NAC'}"

                    rows = pd.DataFrame({
                        "rank":       ranks_arr,
                        "log_rank":   log_ranks,
                        "gender_enc": gender_enc,
                        "group_enc":  float(group_val),
                        "beds":       float(beds),
                        "ac":         float(ac),
                        "seats":      seats,
                        "fill":       fill,
                        "premium":    premium,
                        **blk_vec,
                    })[features]

                    raw_probs = predict_proba(model, rows)
                    raw_probs = gaussian_filter1d(raw_probs, sigma=60)
                    raw_probs = np.minimum.accumulate(raw_probs)

                    # Apply mild group exponent before the low-rank anchor blend
                    if exp != 1.0:
                        raw_probs = np.power(np.clip(raw_probs, 0.0, 1.0), exp)

                    # Smoothly blend rank-1 physical prior into calibrated model output
                    # Using max ensures we never pull a strong block's probability down!
                    blended = alpha * np.maximum(rank1_anchor, raw_probs) + (1.0 - alpha) * raw_probs
                    blended = np.minimum.accumulate(blended)
                    blended = np.clip(blended, 0.0, 0.99)

                    results[gender_str][group_str][block][key] = [
                        [rank, round(float(prob), 3)]
                        for rank, prob in zip(RANK_RANGE, blended)
                    ]

    return results


def main():
    print("Loading & cleaning data ...")
    reddit, helper, feedback, anchors = load_data()

    print("Evaluating repeated 5-fold CV (Reddit ground truth) ...")
    evaluate_cv(reddit, helper, feedback)

    print("Training final XGBoost + HistGradientBoosting ensemble ...")
    model, features = train_full(reddit, helper, feedback, anchors)

    print("Generating predictions ...")
    predictions = generate_predictions(model, features)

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
            "_meta": {
                "trainedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                "version": "v4",
                "redditRows": len(reddit),
                "helperRows": len(helper),
                "feedbackRows": len(feedback),
            },
            **predictions,
        }
        json.dump(output, f, separators=(",", ":"))

    size_kb = os.path.getsize(OUTPUT) / 1024
    print(f"\nDone.")
    print(f"  Prediction points : {total:,}")
    print(f"  Output            : {OUTPUT}")
    print(f"  File size         : {size_kb:.1f} KB")

    print("\nSample curves (MH G3):")
    for blk, rk in [("T", "4_AC"), ("T", "3_AC"), ("T", "2_AC"), ("L", "2_AC"), ("R", "3_AC"), ("K", "6_AC"), ("F", "2_NAC")]:
        pts = predictions["M"]["G3"][blk][rk]
        vals = {r: pts[r - 1][1] for r in [1, 100, 250, 500, 750, 1000, 1500, 2000, 3000, 4500]}
        print(f"  M G3 {blk} {rk}: {vals}")


if __name__ == "__main__":
    main()
