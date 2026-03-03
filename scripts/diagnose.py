import pandas as pd
import numpy as np
import json

df = pd.read_csv('scripts/vit_dataset.csv')
labeled = df[df['got_it'].notna()].copy()

print('=== DATASET OVERVIEW ===')
print(f'Total rows: {len(df)}, Labeled: {len(labeled)}')
pos = int((labeled['got_it']==1).sum())
neg = int((labeled['got_it']==0).sum())
print(f'got_it balance: pos={pos} ({pos/len(labeled)*100:.0f}%), neg={neg} ({neg/len(labeled)*100:.0f}%)')
print()

print('=== MISSING VALUES (labeled rows) ===')
for col in ['rank','gender','group','beds','ac','block']:
    miss = labeled[col].isna().sum()
    print(f'  {col:8s}: {miss} missing ({miss/len(labeled)*100:.0f}%)')
print()

print('=== RANK DISTRIBUTION ===')
print(labeled['rank'].describe())
outliers = labeled[labeled['rank'] > 9500]
print(f'  Rank > 9500: {len(outliers)} rows')
print(f'  Rank < 1: {len(labeled[labeled["rank"] < 1])} rows')
print()

print('=== ROWS PER GROUP ===')
print(labeled['group'].value_counts(dropna=False))
print()

print('=== ROWS PER GENDER ===')
print(labeled['gender'].value_counts(dropna=False))
print()

print('=== ROWS PER BLOCK (top 20) ===')
print(labeled['block'].value_counts(dropna=False).head(20))
print()

print('=== CLASS BALANCE PER BLOCK ===')
for block, grp in sorted(labeled.dropna(subset=['block']).groupby('block')):
    pos = int((grp['got_it']==1).sum())
    neg = int((grp['got_it']==0).sum())
    print(f'  {block:4s}: pos={pos}, neg={neg}, n={len(grp)}')
print()

print('=== GROUP x GENDER coverage ===')
print(pd.crosstab(labeled['group'], labeled['gender'], dropna=False))
print()

print('=== BLOCKS WITH ONLY 1 CLASS (model cant learn these) ===')
for block, grp in sorted(labeled.dropna(subset=['block']).groupby('block')):
    classes = grp['got_it'].unique()
    if len(classes) == 1:
        print(f'  {block:4s}: only got_it={int(classes[0])} ({len(grp)} rows)')
print()

print('=== DUPLICATE ROWS ===')
dupes = labeled.duplicated(subset=['rank','gender','group','beds','ac','block']).sum()
print(f'  Exact duplicates: {dupes}')
print()

print('=== AC FIELD SANITY CHECK ===')
print('  ac value counts:', labeled['ac'].value_counts(dropna=False).to_dict())
# Check blocks that should be NAC-only but have ac=1
nac_only = ['C','E','F']
for block in nac_only:
    bad = labeled[(labeled['block']==block) & (labeled['ac']==1)]
    if len(bad):
        print(f'  WARNING: {len(bad)} rows in {block} (NAC-only) have ac=1')

# Check blocks that should be AC-only but have ac=0
ac_only = ['K','M','MX','R','T']
for block in ac_only:
    bad = labeled[(labeled['block']==block) & (labeled['ac']==0)]
    if len(bad):
        print(f'  WARNING: {len(bad)} rows in {block} (AC-only) have ac=0')
print()

print('=== GROUP ENCODING IS ORDINAL - checking if G3 < G2 is meaningful ===')
for g in ['G1','G2','G3','G4']:
    rows = labeled[labeled['group']==g]
    if len(rows):
        print(f'  {g}: n={len(rows)}, mean_rank={rows["rank"].mean():.0f}, pos_rate={rows["got_it"].mean():.2f}')
