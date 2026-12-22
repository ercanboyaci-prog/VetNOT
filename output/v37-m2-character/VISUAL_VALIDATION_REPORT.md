# VET NOT STUDIO V3.7 — M2 Visual Validation Report

Status: **AUTOMATED_PASS / VISUAL_APPROVAL_PENDING**

> Human visual approval is mandatory before proceeding to M3. Automated checks do not substitute for artistic sign-off.

## Generated Visual Artifacts (29 PNGs)
- **Model Sheets (6)**: `model-sheets/CAT_DIRECTION_MODEL_SHEET.png`, `CAT_SITTING_POSE_SHEET.png`, `CAT_STANDING_POSE_SHEET.png`, `CAT_REAR_ANATOMY_DETAIL.png`, `CAT_LEGACY_IDENTITY_COMPARISON.png`, `CAT_IDLE_MOTION_CONTACT_SHEET.png`.
- **Transparent Individual Poses (16)**: `individual-poses/CAT_SIT_*.png` (8) and `individual-poses/CAT_STAND_*.png` (8).
- **Pilot Diagnostic Frames (7)**: Pilot A (`catTurnsBack`: CTB1 back, CTB2 rear 3/4 right, CTB3 front 3/4 left, CTB4 side/front 3/4 check) and Pilot B (`catFlehmenResponse`: CFR1 leftSide, CFR4 front 3/4 left, CFR5 front 3/4 right).

## Defects Caught & Fixed During Visual Inspection
1. Fixed palette swatch labels in `CAT_LEGACY_IDENTITY_COMPARISON.png` (`eyeIris`, `medallion` instead of undefined keys).
2. Moved left callout labels in `CAT_REAR_ANATOMY_DETAIL.png` into a dedicated margin column (zero overlap over cat anatomy).
3. Fixed standing leg layering (tucked behind rounded fur torso), rear 3/4 standing tail origin, and back standing tail curve.
4. Fixed seated `rearThreeQuarter` torso so it no longer shows front chest legs beneath a back-facing head.
5. Tuned cell scale padding in `CAT_STANDING_POSE_SHEET.png` and `CAT_IDLE_MOTION_CONTACT_SHEET.png` so ear tips sit comfortably inside cell frames.

## Legacy Parity Confirmation
- 5/5 pre-M2 vs post-M2 legacy V3.6 frames are **100% byte-for-byte identical** (`diffPixels: 0`, `pixelDiffPercent: 0%`).
