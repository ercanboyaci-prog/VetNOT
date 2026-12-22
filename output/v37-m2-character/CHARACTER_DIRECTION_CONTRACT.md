# VET NOT STUDIO V3.7 — M2 Character Direction Contract

Source module: `src/characters/direction/characterDirectionContract.ts`

## Coordinate Convention (Top-Down Clockwise Yaw)
| Direction | Angle | Legacy `baseView` | `mirrorX` | Variant Source | Rear? |
|---|---:|---|---|---|---:|
| `front` | 0° | `front` | `false` | `canonical_drawn` | No |
| `frontThreeQuarterRight` | 45° | `frontThreeQuarter` | `false` | `canonical_drawn` | No |
| `rightSide` | 90° | `sideRight` | `false` | `canonical_drawn` | No |
| `rearThreeQuarterRight` | 135° | `rearThreeQuarter` | `false` | `canonical_drawn` | Yes |
| `back` | 180° | `back` | `false` | `canonical_drawn` | Yes |
| `rearThreeQuarterLeft` | 225° | `rearThreeQuarter` | `true` | `mirrored_variant` | Yes |
| `leftSide` | 270° | `sideRight` | `true` | `mirrored_variant` | No |
| `frontThreeQuarterLeft` | 315° | `frontThreeQuarter` | `true` | `mirrored_variant` | No |

## Honest Variant Summary
- **5 canonical drawn views**: `front`, `frontThreeQuarterRight`, `rightSide`, `rearThreeQuarterRight`, `back`.
- **3 horizontally mirrored variants**: `frontThreeQuarterLeft`, `leftSide`, `rearThreeQuarterLeft`.
- **Rule**: Horizontal mirroring is NEVER used to substitute front for back.

## Validation & Failure Behavior
- Angle normalization wraps any finite degree into `[0, 360)` and rejects `NaN`/`Infinity` (`invalid_angle`).
- Unknown direction strings throw `CharacterDirectionError('invalid_direction_input')`.
- Static body/head yaw delta > 90° or visible front/side head on a rear body throws `invalid_body_head_combination`.
- Rear directions on `VETNOT_DOG_01`, `VETNOT_VET_FEMALE_01`, `VETNOT_OWNER_FEMALE_01`, `VETNOT_OWNER_MALE_01` throw `unsupported_character_direction`.
- Unsupported pose/direction combos (e.g. `walk` on `back`, `sniff` on `back`) throw `unsupported_direction_pose_combination`.
- Rear views (`rearThreeQuarterRight`, `back`, `rearThreeQuarterLeft`) strictly force `allowFacialOverlays=false`, `allowBlinkOverlay=false`, `allowsEyeGaze=false`, `effectiveLookX=0`, `effectiveLookY=0`.
