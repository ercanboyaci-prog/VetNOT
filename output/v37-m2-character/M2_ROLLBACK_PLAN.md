# Vet Not Studio V3.7 — M2 Rollback Plan

## 1. Instant Runtime Rollback (Zero Code Changes)
- Classic Studio mode and omitted `options.characterDirectionMode` default to `'v36_legacy'`.
- Switching `templateMode` to `'classic'` (or omitting `characterDirectionMode` / leaving `_useV361Characters = false`) immediately restores the original V3.6 inline character rendering path with zero side effects on V3.6 scenes.
- M1 timing mode (`timingMode: 'v36_legacy' | 'v37_cue_relative'`) remains completely orthogonal and can be rolled back independently.

## 2. File-Level Rollback
Exact pre-change SHA-256 hashes and byte sizes for every touched source file are recorded in `output/v37-m2-character/M2_BASELINE_MANIFEST.json`.
Protected directories and assets NOT modified in M2:
- `snapshots/v3.6-yedek/`
- `assets/character-references/`
- `public/assets/aistudio/`
- `public/v363-*` and `public/v3631-*`
- `output/v37-m0-audit/`
- `output/v37-m1-timeline/`

To roll back M2 source edits:
1. Restore each modified file listed in `M2_CHANGED_FILES.json` to its pre-change revision (verifying SHA-256 against `M2_BASELINE_MANIFEST.json`).
2. Delete newly added files: `src/characters/direction/characterDirectionContract.ts` and `src/engine/m2CharacterDirection.test.ts`.
3. Re-run `npm test`, `npm run lint`, and `npm run build` to confirm baseline health.
