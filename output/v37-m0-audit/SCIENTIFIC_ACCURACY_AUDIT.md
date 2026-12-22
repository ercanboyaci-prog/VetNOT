# VET NOT STUDIO V3.7 — M0 SCIENTIFIC ACCURACY AUDIT

**Generated:** 2026-12-22  
**Pilots Audited:** `catTurnsBack` (Video #28) & `catFlehmenResponse` (Video #29)  
**Policy:** No scientific citations invented. All claims lacking verifiable URLs/DOIs are marked `SOURCE_VERIFICATION_REQUIRED`.

## 1. Pilot #28 — `catTurnsBack` (`Kediniz Neden Size Arkasını Dönerek Oturuyor?`)

| Claim / Element | Location | Assessment | Marker |
| --- | --- | --- | --- |
| "size güvendiğinin bir işareti olabilir" | `catTurnsBackRenderer.ts:434,468`, `timelineData.ts:4719` | Appropriately hedged with *"olabilir"*; avoids claiming certainty. | OK (hedged phrasing) |
| "Küsmek mi? ... Küsmek değil!" | `catTurnsBackRenderer.ts:328,370` | Broadly reasonable to counter anthropomorphism, though a cat turning away can also reflect stress/disengagement/pain depending on context; context check needed. | `SOURCE_VERIFICATION_REQUIRED` |
| Vet warning signs (sudden hiding, withdrawal, lethargy) | `catTurnsBackRenderer.ts:532,563-567` | Sensible general veterinary triage advice. | `SOURCE_VERIFICATION_REQUIRED` |
| References in `VIDEO_PROJECTS.catTurnsBack.sources` | `timelineData.ts:4715-4726` | Names `AAFP / ISFM` and `International Cat Care` with Turkish summaries, but provides **no URLs, DOIs, or publication dates**. | `SOURCE_VERIFICATION_REQUIRED` |
| Vision cone visual (`drawVisionCone`) | `catTurnsBackRenderer.ts:263-291,492` | Decorative schematic cone pointing forward-left from a **mirrored seated cat**; does not visually show actual feline horizontal field of view (~200°) or a true rear-facing posture. | `SOURCE_VERIFICATION_REQUIRED` |

## 2. Pilot #29 — `catFlehmenResponse` (`Kediniz Bir Şeyi Kokladıktan Sonra Neden Ağzını Açık Tutuyor?`)

| Claim / Element | Location | Assessment | Marker |
| --- | --- | --- | --- |
| **Vomeronasal Organ Anatomy Diagram** | `catFlehmenResponseRenderer.ts:366-496` (`drawPalateOrganDiagram`) | **ANATOMICAL INACCURACY:** Renders a single teal oval hanging loosely inside the oral cavity roof and calls it `'ÖZEL KOKU NOKTASI'` without depicting the **incisive papilla / nasopalatine duct** pathway connecting the oral cavity (behind upper incisors) up to the **paired vomeronasal (Jacobson's) organ** situated in the ventral nasal cavity above the hard palate. | `REQUIRES_ANATOMY_CORRECTION` + `SOURCE_VERIFICATION_REQUIRED` |
| **Fixed Duration Threshold (`1–3 sn`)** | `catFlehmenResponseRenderer.ts:728` | **UNSUPPORTED FIXED NUMBER:** On-screen label prints `'1–3 sn · Normal refleks ✓'`, contradicting spoken script `'genellikle birkaç saniye sürüyor'` (`L682`). Flehmen episodes vary widely and can last longer than 3 seconds without being abnormal. | `SOURCE_VERIFICATION_REQUIRED` |
| **Normal Flehmen vs Open-Mouth Breathing / Respiratory Distress** | `catFlehmenResponseRenderer.ts:739,769-775`, `timelineData.ts:4691` | **GOOD CLINICAL DISTINCTION:** Clearly separates transient Flehmen from persistent open-mouth state, drooling (`salyası akıyorsa`), and labored breathing (`nefes almakta zorlanıyorsa`) as urgent vet signs. Could be reinforced visually (currently uses generic clinic stand scene, no visual comparison between brief Flehmen vs panting/open-mouth distress). | `SOURCE_VERIFICATION_REQUIRED` |
| References in `VIDEO_PROJECTS.catFlehmenResponse.sources` | `timelineData.ts:4682-4693` | Names `Cornell Feline Health Center` and `International Cat Care` with Turkish summaries, **no URLs, DOIs, or publication dates**. | `SOURCE_VERIFICATION_REQUIRED` |
| Spoken claim "ağzının üst kısmında bulunan özel bir koku algılama organı" | `timelineData.ts:215-243`, `catFlehmenResponseRenderer.ts:639` | Acceptable 7th-grade simplification for spoken narration, though anatomically the ducts open on the roof of the mouth while the paired organ lies above the hard palate. | `SOURCE_VERIFICATION_REQUIRED` |

## 3. Cross-Cutting Clinical / Hook Metadata Defect
- `src/engine/hookEngine.ts:118` emits `'Kedi kum kabında sonuçsuz ıkınır; ıslak topak yoktur, sahip şaşırır.'` as the `first_frame_event` description for **every non-`bathroom` project**, including both `catTurnsBack` and `catFlehmenResponse`.
