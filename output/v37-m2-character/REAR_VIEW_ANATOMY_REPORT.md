# VET NOT STUDIO V3.7 — M2 Rear-View Anatomy Report

## Defects Identified & Resolved in M2
1. **Standing torso mismatch (`catRenderer.ts`)**: Previously, `actingEngine.ts` lacked `case 'stand':` (falling back silently to `'sit'`), and `pose.posture === 'stand'` always drew a sideways horizontal torso regardless of view. M2 maps `animation === 'stand'` explicitly to `posture: 'stand'` and draws anatomically consistent upright silhouettes for `front`, `frontThreeQuarter`, `rearThreeQuarter`, and `back`.
2. **Standing leg layering & rear tail placement**: Legs are now drawn before the standing torso so upper caps tuck cleanly beneath the fur silhouette. On `rearThreeQuarter` standing, the tail emerges behind the rear flank rather than slicing across dorsal stripes. On `back` standing, the tail curls naturally upward from the lower rump.
3. **Rear 3/4 seated body mismatch**: Previously, `rearThreeQuarter` seated view rendered front chest striped legs below a back-facing head. M2 replaces those with continuous dorsal tabby stripes, a tucked rear haunch curve, hind paw on the near side, and a peeking far front paw tip.
4. **Strict rear facial/blink/medallion suppression**: `safePose` zeroes `lookX`, `lookY`, and `eyeOpen`, forces `blinkOpen = 1`, and hides eyes, nose, whiskers, pink inner ears, and front gold medallion on `back` and `rearThreeQuarter`. Verified by T15 (0 green iris pixels) and T16 (byte-identical PNG across `blinkOpen=0` and `blinkOpen=1`).

## Known Limitations (Honest Scope)
- `leftSide`, `frontThreeQuarterLeft`, and `rearThreeQuarterLeft` are horizontally mirrored variants of their right-side canonical counterparts.
- Full animated turning transitions, full Flehmen expression rigging, walking cycles on rear views, and non-cat rear views are intentionally deferred beyond M2.
