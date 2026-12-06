import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, formatRoute } from '../routes.js';
import { slug, photoSrc, projectSrc, stillOf, baseOf, shortTitle } from '../data.js';

test('parseRoute reads Home in every form', () => {
  for (const h of ['', '#', '#/', '#//']) assert.deepEqual(parseRoute(h), { branch: null, child: null, page: null });
});

test('parseRoute lowercases and decodes', () => {
  assert.deepEqual(parseRoute('#/Photography/URBAN'), { branch: 'photography', child: 'urban', page: null });
  assert.deepEqual(parseRoute('#/ai/print-board'), { branch: 'ai', child: 'print-board', page: null });
  assert.deepEqual(parseRoute('#/ai/page/notes'), { branch: 'ai', child: null, page: 'notes' });
});

test('formatRoute round-trips', () => {
  for (const h of ['#/', '#/photography', '#/photography/3dcp', '#/websites/burnout-help', '#/ai/page/notes'])
    assert.equal(formatRoute(parseRoute(h)), h);
});

test('asset helpers', () => {
  assert.equal(slug('3DCP'), '3dcp');
  assert.equal(photoSrc('images/Urban/Kees-Leemeijer_X.webp', 768), '/images/Urban/Kees-Leemeijer_X-768w.webp');
  assert.equal(projectSrc('images/mega-highrise_timber_beampacking and final structure.jpg'), '/cv/images/mega-highrise_timber_beampacking%20and%20final%20structure.jpg');
  assert.equal(stillOf('images/vertico-slicer_toolpath-simulation.gif'), 'images/vertico-slicer_toolpath-simulation.jpg');
  assert.equal(stillOf('images/print-board_value.gif'), 'images/print-board_value.gif');
  assert.equal(baseOf('/images/Urban/A-1024w.webp'), baseOf('http://x/images/Urban/A-768w.webp'));
  assert.equal(shortTitle('Print Board: AI-built Print Review'), 'Print Board');
  assert.equal(shortTitle('ifc-sql: Ask Your Building Models'), 'ifc-sql');
  assert.equal(shortTitle('Vasecreator: AI Co-design'), 'Vasecreator: AI Co-design');
  assert.equal(shortTitle('EvapMargin'), 'EvapMargin');
});
