# VET NOT STUDIO V3.7 — M2.1 Anatomy & Directional Perspective Refinement Report

- **Character ID**: `VETNOT_CAT_01`
- **Status**: `M21_AUTOMATED_PASS_VISUAL_APPROVAL_PENDING`
- **Next Milestone**: `M3 STATUS: LOCKED` (awaiting external human visual approval)
- **Scope**: Stylized 2D Canvas anatomy & directional perspective refinement inside production `src/characters/renderers/catRenderer.ts`. No character redesign, no duplicate renderer, no M3 behavior animation.

## 1. Front View Identity Lock
- `CAT_SIT_FRONT.png` matches the locked M2 baseline **byte-identically (0 diff pixels)**.
- Baseline SHA-256: `cd100fe954f870a051719cc9d2d915ee3ab9da9d48c292ac05f458cdda2723eb`
- M2.1 SHA-256: `cd100fe954f870a051719cc9d2d915ee3ab9da9d48c292ac05f458cdda2723eb`
- Preserved exact head silhouette, eyes, nose/mouth, ears, forehead M-stripes, cheek stripes, whisker placement, palette, collar/medallion, and outline.

## 2. Key Refinements Applied
1. **Quadrupedal Standing Anatomy (All 8 Directions)**: Replaced straight column legs with `drawForelimbQuadruped` (tapered shoulder → soft elbow → slender forearm → grounded flat paw) and `drawHindlimbQuadruped` (pelvic thigh → forward stifle/knee → angled rear hock → metatarsus → grounded rear paw). Added `openTopStroke` so attached limbs flow organically from the torso/pelvis without harsh horizontal cut lines.
2. **Side Sitting Perspective (90° & 270°)**: Replaced front-facing seated body with a coherent side-profile torso, folded hindquarter with tucked rear paw, perspective-layered forelimbs, natural tail root, and slanted collar with throat-edge medallion.
3. **Rear Three-Quarter Perspective (135° & 225°)**: Integrated far-cheek/snout contour inside `traceSkull()` (eliminating the pasted floating circle), added tapered emerging whiskers, occipital dorsal stripes, sculpted haunch crease shading (no pasted circle), grounded tucked hind paw, and peeking far front paw tip. Strictly zero eyes, blink, gaze, or medallion.
4. **Full Back View (180°)**: Sculpted haunches, subtle outer tucked hind paws, blended caudal tail root using `openBase` stroke (eliminating flat seam line and smudge cap), and curved rear nape collar with **no medallion**.
5. **Front Three-Quarter Refinement (45° & 315°)**: Subtle skull asymmetry, shifted white blaze/muzzle/forehead M-stripes, narrower far eye, foreshortened far whiskers, shifted chest bib, perspective-layered forelimbs, and curved collar.

## 3. Honest Limitations
- Uses **5 canonical drawn views + 3 horizontally mirrored variants** (front/back are never substituted by mirroring).
- Anatomy is intentionally **stylized 2D veterinary-educational illustration**, not photorealistic skeletal simulation.
- M3 dynamic behavior animations (walking cycles, turning transitions, Flehmen response) are **not implemented** in M2.1 and remain locked.
- Automated verification confirms geometry, determinism, rear suppression, identity lock, and legacy parity; **human artistic approval is required** before unlocking M3.

## 4. Verification Summary
- `npm test`: **73/73 PASS** (exit 0), including `M21-T01`–`M21-T07`.
- `fastShortFormat.test.ts`: **3/3 PASS** (exit 0).
- `npm run lint` (`tsc --noEmit`): **0 errors** (exit 0).
- `npm run build` (`vite build`): **built in 1.73s** (exit 0).
- Legacy V3.6 Regression: **5/5 frames byte-identical** (`allByteIdentical: true`).
- Deliverables: **10 sheets/comparisons + 16 transparent individual poses + 7 pilot frames = 33 PNGs**, plus **9 reports**.
