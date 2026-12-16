// Barry, Slack 2026-12-16: Sticks sends people to hello@mygigpost.com only. The venue prompt named
// support@mygigpost.com, so GPT passed that address on whenever it had no answer.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

for (const file of ['server.js', 'GigPost_Assistant_Knowledge.md']) {
  test(`${file} names no GigPost address but hello@`, () => {
    const found = fs.readFileSync(path.join(ROOT, file), 'utf8').match(/[\w.+-]+@mygigpost\.com/gi) || [];
    assert.ok(found.length > 0, 'the contact address is there at all');
    assert.deepStrictEqual([...new Set(found.map((a) => a.toLowerCase()))], ['hello@mygigpost.com']);
  });
}
