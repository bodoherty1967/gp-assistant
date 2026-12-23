// The standalone page's "Read aloud" button sent each answer to /tts, which used OpenAI's tts-1
// voice. OpenAI shuts tts-1 down on January 6, 2027, and Barry chose to remove the button
// (2026-12-23) rather than rebuild it. These checks keep both halves gone: no route that could
// spend the OpenAI account on speech, and no button that would call a route that is not there.
const { test, after } = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');

const ROOT = path.join(__dirname, '..');
const running = [];

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, () => { const { port } = s.address(); s.close(() => resolve(port)); });
    s.on('error', reject);
  });
}
async function start() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gpa-noread-'));
  fs.writeFileSync(path.join(dir, 'kb-qa.json'), '[]');
  const port = await freePort();
  const child = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { PATH: process.env.PATH, PORT: String(port), KB_QA_PATH: path.join(dir, 'kb-qa.json'), OPENAI_KEY: 'sk-test-not-a-real-key' }, stdio: 'ignore' });
  running.push({ child, dir });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) {
    try { await fetch(base + '/'); return base; } catch (e) { await new Promise(r => setTimeout(r, 50)); }
  }
  throw new Error('server did not start');
}
after(() => { for (const r of running) { r.child.kill(); fs.rmSync(r.dir, { recursive: true, force: true }); } });

test('POST /tts is gone (404) and nothing in the server calls OpenAI speech', async () => {
  const base = await start();
  const r = await fetch(base + '/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'hello' }) });
  assert.strictEqual(r.status, 404);
  const src = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  assert.ok(!/audio\/speech|tts-1|['"]\/tts['"]/.test(src), 'server.js must not call OpenAI speech or serve /tts');
});

test('the standalone page has no Read aloud button and never calls /tts', async () => {
  const base = await start();
  const html = await (await fetch(base + '/')).text();
  assert.ok(html.includes('addMessage'), 'served the chat page');
  assert.ok(!/speak-btn|Read aloud|speakText|['"]\/tts['"]/.test(html), 'the page must not draw a read-aloud button or call /tts');
});
