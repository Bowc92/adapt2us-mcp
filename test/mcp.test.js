'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');

function rpc(messages) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [path.join(__dirname, '..', 'index.js')], {
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    let buf = '';
    const out = [];
    proc.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (line) out.push(JSON.parse(line));
        if (out.length === messages.filter((m) => m.id !== undefined).length) {
          proc.kill();
          clearTimeout(timer);
          resolve(out);
        }
      }
    });
    proc.on('error', reject);
    for (const m of messages) proc.stdin.write(JSON.stringify(m) + '\n');
    const timer = setTimeout(() => { proc.kill(); reject(new Error('timeout')); }, 15000);
  });
}

test('initialize, tools/list, about_adapt2us round-trip', async () => {
  const res = await rpc([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'about_adapt2us', arguments: {} } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'wall_join_info', arguments: {} } },
  ]);
  assert.strictEqual(res[0].result.serverInfo.name, 'adapt2us-mcp');
  const names = res[1].result.tools.map((t) => t.name);
  assert.ok(names.includes('wall_bricks'));
  assert.ok(names.includes('bible_passage'));
  const about = JSON.parse(res[2].result.content[0].text);
  assert.strictEqual(about.pillars.length, 3);
  const join = JSON.parse(res[3].result.content[0].text);
  assert.ok(join.join_url.includes('/wall/join'));
});
