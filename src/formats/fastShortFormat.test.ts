import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applySingleCtaToScript,
  auditScriptCta,
  detectPetSpeciesFromText,
  FAST_25_35_TIMELINE_SEGMENTS,
  getCtaTemplatesForSpecies,
} from './fastShortFormat';

test('Hızlı test formatı 25–35 sn çizelgesi 6 kesintisiz segmentten oluşur', () => {
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS.length, 6);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[0].startSec, 0);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[0].endSec, 2);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[1].startSec, 2);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[1].endSec, 5);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[2].startSec, 5);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[2].endSec, 15);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[3].startSec, 15);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[3].endSec, 25);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[4].startSec, 25);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[4].endSec, 32);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[5].startSec, 32);
  assert.equal(FAST_25_35_TIMELINE_SEGMENTS[5].endSec, 35);
});

test('CTA denetimi kalıp ifadeyi ve birden fazla etkileşim hedefini yakalar', () => {
  const cliché = auditScriptCta('Kediniz miyavlıyor. Beğenmeyi ve abone olmayı unutmayın.');
  assert.equal(cliché.hasGenericCliché, true);
  assert.ok(cliché.warningsTr.length >= 1);

  const multi = auditScriptCta(
    'Sizin kediniz de bunu yapıyor mu? Yorumlara yazın. Bunu kedisi olan bir arkadaşınıza gönderin.'
  );
  assert.equal(multi.hasMultipleGoals, true);
  assert.deepEqual(multi.detectedGoals, ['comment', 'share']);

  const clean = auditScriptCta(
    "Kedinizin size anlatmaya çalıştığı şeyleri öğrenmek için Vet Not'u takip edin."
  );
  assert.equal(clean.hasGenericCliché, false);
  assert.equal(clean.hasMultipleGoals, false);
  assert.deepEqual(clean.detectedGoals, ['follow']);
  assert.equal(clean.warningsTr.length, 0);
});

test('applySingleCtaToScript eski CTA cümlelerini tek hedefle değiştirir', () => {
  assert.equal(detectPetSpeciesFromText('Kedinizin göz kırpması ne anlama gelir?'), 'cat');
  const templates = getCtaTemplatesForSpecies('cat');
  assert.equal(templates.length, 4);

  const original =
    'Kediniz yavaş göz kırpıyorsa güvende hissediyor demektir. Yorumlara yazın. Beğenmeyi ve abone olmayı unutmayın.';
  const updated = applySingleCtaToScript(original, templates[0].text);
  assert.equal(
    updated,
    "Kediniz yavaş göz kırpıyorsa güvende hissediyor demektir. Kedinizin size anlatmaya çalıştığı şeyleri öğrenmek için Vet Not'u takip edin."
  );
  const audit = auditScriptCta(updated);
  assert.equal(audit.warningsTr.length, 0);
  assert.deepEqual(audit.detectedGoals, ['follow']);
});
