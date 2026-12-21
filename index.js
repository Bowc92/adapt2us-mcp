#!/usr/bin/env node
'use strict';

// adapt2us-mcp — Model Context Protocol server for the ADAPT2US platform.
// Gives Claude, ChatGPT, Cursor, VS Code and any MCP client live access to:
//   - the Great American Business Wall (listings, bricks, featured, tiers)
//   - ADAPT2US field services (pressure washing, landscaping, RV repair,
//     mobile mechanic) and quote requests
//   - ADAPT2US products and open-source packages
//   - Bible passage lookup and scripture search (11 open versions)
// No API key for read tools. MIT licensed. By ADAPT2US — https://adapt2us.com
// One Brand. Many Solutions. One Mission.

const readline = require('node:readline');
const { ToolRegistry } = require('adapt2us-agent-connector');
const { parseReference } = require('adapt2us-bible-ref');

const SITE = (process.env.ADAPT2US_API || 'https://adapt2us.com').replace(/\/$/, '');
const BIBLE = (process.env.ADAPT2US_BIBLE_API || 'https://bible.adapt2us.com').replace(/\/$/, '');

async function getJson(url) {
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  return res.json();
}

const registry = new ToolRegistry();

registry.register('about_adapt2us', {
  description:
    'What ADAPT2US is: software platform, operating field-services business, ' +
    'and the Great American Business Wall that funds ministries. Start here.',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({
    name: 'ADAPT2US',
    tagline: 'One Brand. Many Solutions. One Mission.',
    faith_tagline: 'Faith in Action. Hope in Motion.',
    website: 'https://adapt2us.com',
    pillars: [
      {
        name: 'Software platform',
        detail:
          'Conversational, voice-capable workspace that adapts to the user and ' +
          'can operate a whole business through bounded, reviewable tasks. ' +
          'Products (CRM, Workspace, Hosting, Investigate, Bible, Mail) are ' +
          'available individually under one account.',
        url: 'https://adapt2us.com/pricing/',
      },
      {
        name: 'Field services',
        detail:
          'Operating business: pressure washing, landscaping, RV repair, ' +
          'mobile mechanic. Real jobs that put people to work.',
        url: 'https://adapt2us.com/field-services/',
      },
      {
        name: 'Great American Business Wall',
        detail:
          'Businesses pay for listing and visibility; 20% of eligible sales ' +
          'goes back to ministries (10% One True Vine + 10% Prodigal Farm), ' +
          'funding jobs, sobriety and getting people off the streets.',
        url: 'https://adapt2us.com/wall',
      },
    ],
  }),
});

registry.register('wall_bricks', {
  description:
    'Live Great American Business Wall bricks: permanent numbered listings ' +
    'and the next available brick number.',
  parameters: { type: 'object', properties: {} },
  handler: async () => getJson(`${SITE}/wall/api/tier/bricks`),
});

registry.register('wall_featured', {
  description:
    'Featured Wall sponsors by category and their current status.',
  parameters: { type: 'object', properties: {} },
  handler: async () => getJson(`${SITE}/wall/api/tier/featured`),
});

registry.register('wall_join_info', {
  description:
    'How a business or community supporter joins the Great American ' +
    'Business Wall: tiers, prices, and what each unlocks.',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({
    join_url: 'https://adapt2us.com/wall/join',
    mission:
      'Businesses are recognized on the Wall; 20% of eligible sales funds ' +
      'One True Vine Ministries (10%) and Prodigal Farm Ministries (10%) — ' +
      'jobs, sobriety, people off the streets. It is not a donation; ' +
      'businesses pay for listing and visibility.',
    business_tiers: [
      { name: 'Basic', price: 'Free', note: 'Listing publishes live immediately' },
      { name: 'Founding supporter', price: '$5 once' },
      { name: 'Business partner', price: '$25/mo' },
      { name: 'Annual partner', price: '$250/yr' },
      { name: 'Corporate sponsor', price: '$1,000+ by quote' },
    ],
    community_supporters: 'Individuals join free or custom $1+',
    paid_checkout_status:
      'Free listings are live now. Paid tiers are opening shortly — see the join page for current status.',
  }),
});

registry.register('field_services', {
  description:
    'ADAPT2US field services: what is offered and how to request a quote.',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({
    services: ['Pressure washing', 'Landscaping', 'RV repair', 'Mobile mechanic'],
    quote_url: 'https://adapt2us.com/field-services/',
    note: 'Request a quote on the field-services page.',
  }),
});

registry.register('list_products', {
  description: 'ADAPT2US software products, each available individually.',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({
    pricing_url: 'https://adapt2us.com/pricing/',
    products: [
      { name: 'Workspace', url: 'https://workspace.adapt2us.com' },
      { name: 'Bible', url: 'https://bible.adapt2us.com', note: 'Reader, ministry projector, 11 open versions' },
      { name: 'CRM', url: 'https://adapt2us.com' },
      { name: 'Hosting / Builder', url: 'https://adapt2us.com' },
      { name: 'Investigate', url: 'https://adapt2us.com' },
      { name: 'Mail', url: 'https://mail.adapt2us.com' },
    ],
    note: 'See pricing page for current Live vs Early Access status per product.',
  }),
});

registry.register('open_source_packages', {
  description: 'ADAPT2US open-source packages on npm and GitHub (MIT).',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({
    packages: [
      'adapt2us-bible-ref',
      'adapt2us-bible-search',
      'adapt2us-agent-connector',
      'adapt2us-bible-mcp',
      'adapt2us-mcp',
    ].map((name) => ({
      name,
      npm: `https://www.npmjs.com/package/${name}`,
      github: `https://github.com/Bowc92/${name}`,
      install: `npm install ${name}`,
    })),
  }),
});

registry.register('bible_passage', {
  description:
    'Get Bible passage text. Forgiving references: typos ("jhon 3:16"), ' +
    'spoken forms ("John three sixteen"), ranges, whole chapters. ' +
    '11 open versions (WEB default, KJV, BSB, LSV, YLT and more).',
  parameters: {
    type: 'object',
    properties: {
      reference: { type: 'string', description: 'Bible reference, e.g. "John 3:16"' },
      version: { type: 'string', description: 'Version code, e.g. WEB, KJV, BSB' },
    },
    required: ['reference'],
  },
  handler: async ({ reference, version }) => {
    const parsed = parseReference(reference);
    const ref = parsed && parsed.normalized ? parsed.normalized : reference;
    const v = (version || 'WEB').toUpperCase();
    return getJson(`${BIBLE}/app/api/passage?ref=${encodeURIComponent(ref)}&version=${encodeURIComponent(v)}`);
  },
});

registry.register('bible_search', {
  description: 'Full-text scripture search across a Bible version.',
  parameters: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Words or phrase to search for' },
      version: { type: 'string', description: 'Version code, e.g. WEB, KJV' },
    },
    required: ['query'],
  },
  handler: async ({ query, version }) => {
    const v = (version || 'WEB').toUpperCase();
    return getJson(`${BIBLE}/app/api/search?q=${encodeURIComponent(query)}&version=${encodeURIComponent(v)}`);
  },
});

// ---- MCP stdio transport (newline-delimited JSON-RPC 2.0) ----

const SERVER_INFO = { name: 'adapt2us-mcp', version: '0.1.0' };

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

async function handle(msg) {
  const { id, method, params } = msg;
  if (id === undefined || id === null) return;
  try {
    let result;
    if (method === 'initialize') {
      result = {
        protocolVersion: (params && params.protocolVersion) || '2025-03-26',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      };
    } else if (method === 'ping') {
      result = {};
    } else if (method === 'tools/list') {
      result = {
        tools: registry.definitions().map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: t.parameters,
        })),
      };
    } else if (method === 'tools/call') {
      const out = await registry.call(params.name, params.arguments || {});
      result = {
        content: [{ type: 'text', text: JSON.stringify(out, null, 2) }],
        isError: Boolean(out && out.error),
      };
    } else {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
      return;
    }
    send({ jsonrpc: '2.0', id, result });
  } catch (err) {
    if (method === 'tools/call') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: String(err && err.message ? err.message : err) }],
          isError: true,
        },
      });
    } else {
      send({ jsonrpc: '2.0', id, error: { code: -32603, message: String(err && err.message ? err.message : err) } });
    }
  }
}

if (require.main === module) {
  const rl = readline.createInterface({ input: process.stdin });
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let msg;
    try { msg = JSON.parse(trimmed); } catch { return; }
    handle(msg);
  });
}

module.exports = { registry, SERVER_INFO };
