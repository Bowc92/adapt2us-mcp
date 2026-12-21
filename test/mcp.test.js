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
          resolve(out.sort((a,b)=>a.id-b.id));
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

test('0.2.0 discovery/system/setup tools, resources, prompts, annotations', async () => {
  const res = await rpc([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'setup_guide', arguments: { client: 'cursor' } } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'openapi_discovery', arguments: {} } },
    { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'adapt2us_system', arguments: {} } },
    { jsonrpc: '2.0', id: 6, method: 'resources/list' },
    { jsonrpc: '2.0', id: 7, method: 'resources/read', params: { uri: 'adapt2us://openapi.json' } },
    { jsonrpc: '2.0', id: 8, method: 'prompts/list' },
    { jsonrpc: '2.0', id: 9, method: 'prompts/get', params: { name: 'join_the_wall', arguments: { business: 'Acme' } } },
    { jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'field_services', arguments: { service: 'pressure' } } },
    { jsonrpc: '2.0', id: 11, method: 'tools/call', params: { name: 'product_info', arguments: { product: 'crm' } } },
  ]);
  assert.strictEqual(res[0].result.serverInfo.version, '0.2.0');
  const tools = res[1].result.tools;
  assert.strictEqual(tools.length, 18);
  assert.ok(tools.every((t) => t.annotations && t.annotations.readOnlyHint === true));
  for (const n of ['company_info','adapt2us_system','setup_guide','openapi_discovery','mcp_discovery','wall_lookup','product_info','bible_versions','bible_parse_reference'])
    assert.ok(tools.some((t) => t.name === n), n);
  assert.ok(JSON.parse(res[2].result.content[0].text).config.mcpServers.adapt2us);
  const oa = JSON.parse(res[3].result.content[0].text);
  assert.strictEqual(oa.openapi.openapi, '3.1.0');
  assert.ok(oa.openapi.paths['/wall/api/tier/bricks'].get);
  assert.ok(!JSON.stringify(oa.openapi.paths).includes('"post"'));
  assert.ok(JSON.parse(res[4].result.content[0].text).safety.includes('read-only'));
  assert.strictEqual(res[5].result.resources.length, 4);
  assert.ok(JSON.parse(res[6].result.contents[0].text).paths);
  assert.strictEqual(res[7].result.prompts.length, 3);
  assert.ok(res[8].result.messages[0].content.text.includes('Acme'));
  assert.deepStrictEqual(JSON.parse(res[9].result.content[0].text).services, ['Pressure washing']);
  assert.strictEqual(JSON.parse(res[10].result.content[0].text).found[0].name, 'CRM');
});
