'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { isoSangVn, vnSangIso } = require('../src/ui/ngay');

test('chuyển ngày giữa ô chọn lịch (yyyy-mm-dd) và dd/mm/yyyy', () => {
  assert.strictEqual(isoSangVn('2026-01-05'), '05/01/2026');
  assert.strictEqual(isoSangVn(''), '');
  assert.strictEqual(vnSangIso('05/01/2026'), '2026-01-05');
  assert.strictEqual(vnSangIso('5/1/2026'), '2026-01-05');
  assert.strictEqual(vnSangIso(''), '');
  assert.strictEqual(vnSangIso('rác'), '');
});
