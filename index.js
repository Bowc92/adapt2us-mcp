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
const { ToolRegistry, READ_ONLY } = require('adapt2us-agent-connector');
const READ_ONLY_ANNOTATIONS = READ_ONLY || { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };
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
  parameters: {
    type: 'object',
    properties: {
      service: { type: 'string', description: 'Optional: pressure washing, landscaping, RV repair, or mobile mechanic' },
    },
  },
  handler: async ({ service }) => {
    const all = ['Pressure washing', 'Landscaping', 'RV repair', 'Mobile mechanic'];
    const match = service
      ? all.filter((x) => x.toLowerCase().includes(String(service).toLowerCase()))
      : all;
    return {
      services: match.length ? match : all,
      ...(service && !match.length ? { note: `No exact match for "${service}"; showing all services.` } : {}),
      quote_url: 'https://adapt2us.com/field-services/',
      quote_checklist: ['Service needed', 'Property/vehicle location (city + ZIP)',
        'Size or scope (sq ft, acreage, vehicle year/make/model)',
        'Photos if available', 'Preferred timing', 'Best contact name, phone and email'],
      note: 'This tool is read-only and does not submit anything. Request the quote on the field-services page.',
    };
  },
});

registry.register('list_products', {
  description: 'ADAPT2US software products, each available individually.',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({
    pricing_url: 'https://adapt2us.com/pricing/',
    products: [
      { name: 'Workspace', url: 'https://workspace.adapt2us.com' },
      { name: 'Bible', url: 'https://bible.adapt2us.com', note: 'Reader, ministry projector, 11 open versions' },
      { name: 'CRM', url: 'https://adapt2us.com/pricing/' },
      { name: 'Hosting / Website Builder', url: 'https://adapt2us.com/pricing/' },
      { name: 'Investigate', url: 'https://adapt2us.com/pricing/' },
      { name: 'AI / Builder', url: 'https://adapt2us.com/pricing/' },
      { name: 'CCPS', url: 'https://adapt2us.com/ccps' },
      { name: 'CCP', url: 'https://adapt2us.com/ccp' },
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


const OPENAPI = require('./openapi.json');
const VERSIONS = ['WEB', 'BSB', 'MSB', 'FBV', 'BBE', 'ULB', 'LSV', 'KJV', 'ASV', 'YLT', 'DBY'];

registry.register('company_info', {
  description: 'ADAPT2US company facts: mission, ministries, contact, and how the model works.',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({
    name: 'ADAPT2US',
    website: 'https://adapt2us.com',
    support_email: 'support@adapt2us.com',
    taglines: ['One Brand. Many Solutions. One Mission.', 'Faith in Action. Hope in Motion.'],
    model: 'Software platform + operating field-services business + Great American ' +
      'Business Wall. Businesses pay for Wall listing/visibility (not a donation); ' +
      '20% of eligible Wall sales goes to ministries: 10% One True Vine Ministries ' +
      '(Callahan, FL) + 10% Prodigal Farm Ministries, funding jobs, sobriety and ' +
      'getting people off the streets.',
    ministries: ['One True Vine Ministries', 'Prodigal Farm Ministries'],
    integrations_url: 'https://adapt2us.com/integrations/',
    pricing_url: 'https://adapt2us.com/pricing/',
  }),
});

registry.register('adapt2us_system', {
  description: 'System/setup facts for this connector: endpoints, safety model, BYOK, limits. Read-only, no API key.',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({
    server: { name: 'adapt2us-mcp', version: '0.2.0', transport: 'stdio',
      registry_name: 'io.github.Bowc92/adapt2us-mcp' },
    safety: 'Every tool in this server is read-only (readOnlyHint). It cannot ' +
      'join the Wall, take payment, submit a quote, send email, or change any ' +
      'account. Those actions happen on adapt2us.com with the user present.',
    endpoints: { site: SITE, bible: BIBLE,
      wall_bricks: `${SITE}/wall/api/tier/bricks`,
      wall_featured: `${SITE}/wall/api/tier/featured` },
    env: { ADAPT2US_API: 'Override site API base', ADAPT2US_BIBLE_API: 'Override Bible API base' },
    byok: 'This server calls no model and needs no key — bring your own MCP ' +
      'client/model (Claude, ChatGPT, Cursor, VS Code, ...). Inside ADAPT2US ' +
      'products, connecting your own OpenAI/Claude/other provider account is ' +
      'the BYOK direction; see https://adapt2us.com/integrations/ for current ' +
      'status per provider. There is no free Muse personal-agent API; any ' +
      'Muse model access is paid/BYOK through its provider, not this package.',
    limits: 'Live tools depend on adapt2us.com / bible.adapt2us.com availability. ' +
      'Paid Wall tiers: free listings live, paid checkout opening shortly (see wall_join_info).',
  }),
});

registry.register('setup_guide', {
  description: 'Install/config snippet for a specific MCP client.',
  parameters: {
    type: 'object',
    properties: { client: { type: 'string',
      enum: ['claude-code', 'claude-desktop', 'cursor', 'vscode', 'chatgpt', 'generic'],
      description: 'MCP client to configure' } },
    required: ['client'],
  },
  handler: async ({ client }) => {
    const json = { mcpServers: { adapt2us: { command: 'npx', args: ['-y', 'adapt2us-mcp'] } } };
    const guides = {
      'claude-code': { command: 'claude mcp add adapt2us -- npx -y adapt2us-mcp' },
      'claude-desktop': { config_file: 'claude_desktop_config.json', config: json },
      cursor: { config_file: '.cursor/mcp.json', config: json },
      vscode: { config_file: '.vscode/mcp.json',
        config: { servers: { adapt2us: { command: 'npx', args: ['-y', 'adapt2us-mcp'] } } } },
      chatgpt: { note: 'Use a ChatGPT surface that supports custom MCP connectors and add a stdio/remote bridge running: npx -y adapt2us-mcp. Availability depends on your ChatGPT plan/workspace.' },
      generic: { command: 'npx', args: ['-y', 'adapt2us-mcp'], config: json },
    };
    return { client, package: 'adapt2us-mcp', npm: 'https://www.npmjs.com/package/adapt2us-mcp',
      ...guides[client],
      try_asking: ["Who is on the Great American Business Wall?",
        'How does my business join the Wall?', 'What does John three sixteen say?'] };
  },
});

registry.register('openapi_discovery', {
  description: 'Bundled OpenAPI 3.1 document for the verified public read-only ADAPT2US endpoints (import into Postman, APIs.guru-style catalogs, or adapt2us-agent-connector toolsFromOpenAPI).',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({
    note: 'Bundled with this package; not yet hosted at adapt2us.com/openapi.json. ' +
      'Only verified public GET endpoints are described — no writes/checkout/accounts.',
    import_with: "const { registerOpenAPI } = require('adapt2us-agent-connector'); registerOpenAPI(registry, openapi); // GET-only by default",
    openapi: OPENAPI,
  }),
});

registry.register('mcp_discovery', {
  description: 'MCP registry/discovery metadata: registry name, packages, install commands, resources and prompts.',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({
    registry_name: 'io.github.Bowc92/adapt2us-mcp',
    server_json: 'Bundled as server.json in the npm package and GitHub repo',
    packages: ['adapt2us-mcp', 'adapt2us-bible-mcp', 'adapt2us-bible-ref',
      'adapt2us-bible-search', 'adapt2us-agent-connector'].map((name) => ({
        name, npm: `https://www.npmjs.com/package/${name}`,
        github: `https://github.com/Bowc92/${name}` })),
    install: 'npx -y adapt2us-mcp',
    resources: ['adapt2us://about', 'adapt2us://openapi.json', 'adapt2us://setup', 'adapt2us://wall/join'],
    prompts: ['join_the_wall', 'request_field_service_quote', 'bible_study'],
  }),
});

registry.register('wall_lookup', {
  description: 'Look up one Wall brick by domain or brick number (read-only).',
  parameters: {
    type: 'object',
    properties: {
      domain: { type: 'string', description: 'e.g. muse.ai' },
      brick: { type: 'number', description: 'Permanent brick number, e.g. 1003' },
    },
  },
  handler: async ({ domain, brick }) => {
    const data = await getJson(`${SITE}/wall/api/tier/bricks`);
    const bricks = data.bricks || [];
    const found = bricks.filter((b) =>
      (domain && String(b.domain).toLowerCase() === String(domain).toLowerCase()) ||
      (brick !== undefined && Number(b.seq) === Number(brick)));
    return { found, next_brick: data.next_brick, total_bricks: bricks.length,
      join_url: 'https://adapt2us.com/wall/join' };
  },
});

registry.register('product_info', {
  description: 'Details for one ADAPT2US product by name (CRM, Workspace, Bible, Mail, Hosting, Investigate, CCPS, CCP, AI).',
  parameters: {
    type: 'object',
    properties: { product: { type: 'string', description: 'Product name' } },
    required: ['product'],
  },
  handler: async ({ product }) => {
    const { products } = await registry.call('list_products', {});
    const q = String(product).toLowerCase();
    const found = products.filter((x) => x.name.toLowerCase().includes(q));
    return { found: found.length ? found : products,
      ...(found.length ? {} : { note: `No exact product match for "${product}"; showing all.` }),
      pricing_url: 'https://adapt2us.com/pricing/',
      note_status: 'See pricing page for current Live vs Early Access status and proposed prices.' };
  },
});

registry.register('bible_versions', {
  description: 'Bible versions available in full through ADAPT2US (11 open versions).',
  parameters: { type: 'object', properties: {} },
  handler: async () => ({ versions: VERSIONS, default: 'WEB',
    note: 'Public-domain/open-licensed with attribution. Licensed translations are not bundled.',
    reader: 'https://bible.adapt2us.com/app' }),
});

registry.register('bible_parse_reference', {
  description: 'Parse/normalize a Bible reference without fetching text (typos and spoken forms OK).',
  parameters: {
    type: 'object',
    properties: { reference: { type: 'string', description: 'e.g. "jhon 3:16"' } },
    required: ['reference'],
  },
  handler: async ({ reference }) => {
    const parsed = parseReference(reference);
    if (!parsed) return { error: `Could not parse reference: ${reference}` };
    return parsed;
  },
});


const RESOURCES = [
  { uri: 'adapt2us://about', name: 'About ADAPT2US', mimeType: 'application/json',
    description: 'Platform, field services and Great American Business Wall',
    text: async () => JSON.stringify(await registry.call('company_info', {}), null, 2) },
  { uri: 'adapt2us://openapi.json', name: 'ADAPT2US public read API (OpenAPI 3.1)',
    mimeType: 'application/json', description: 'Verified public GET endpoints only',
    text: () => JSON.stringify(OPENAPI, null, 2) },
  { uri: 'adapt2us://setup', name: 'MCP setup guide', mimeType: 'application/json',
    description: 'Install snippets per client',
    text: async () => JSON.stringify(await registry.call('setup_guide', { client: 'generic' }), null, 2) },
  { uri: 'adapt2us://wall/join', name: 'Join the Great American Business Wall',
    mimeType: 'application/json', description: 'Tiers, prices and join link',
    text: async () => JSON.stringify(await registry.call('wall_join_info', {}), null, 2) },
];


const PROMPTS = [
  { name: 'join_the_wall', description: 'Help a business join the Great American Business Wall',
    arguments: [{ name: 'business', description: 'Business name', required: false }],
    text: ({ business }) => `Use wall_join_info and wall_bricks, then explain plainly how ${business || 'my business'} joins the Great American Business Wall: free listing first, paid tiers and current checkout status, and that 20% of eligible sales funds One True Vine (10%) and Prodigal Farm (10%). Do not submit anything for me.` },
  { name: 'request_field_service_quote', description: 'Prepare a field-services quote request',
    arguments: [{ name: 'service', description: 'Service needed', required: false }],
    text: ({ service }) => `Use field_services${service ? ` for "${service}"` : ''} and walk me through the quote checklist, then give me the quote link. Do not submit anything for me.` },
  { name: 'bible_study', description: 'Study a passage or topic',
    arguments: [{ name: 'topic_or_reference', description: 'Reference or topic', required: true }],
    text: ({ topic_or_reference }) => `Use bible_parse_reference / bible_passage if "${topic_or_reference}" is a reference, otherwise bible_search. Show the text with version and attribution, then offer cross-references to explore.` },
];

// ---- MCP stdio transport (newline-delimited JSON-RPC 2.0) ----

const SERVER_INFO = { name: 'adapt2us-mcp', version: '0.2.0' };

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
        capabilities: { tools: {}, resources: {}, prompts: {} },
        serverInfo: SERVER_INFO,
      };
    } else if (method === 'ping') {
      result = {};
    } else if (method === 'tools/list') {
      result = {
        tools: registry.definitions().map((t) => ({
          name: t.name,
          ...(t.title ? { title: t.title } : {}),
          description: t.description,
          inputSchema: t.parameters,
          annotations: t.annotations || READ_ONLY_ANNOTATIONS,
        })),
      };
    } else if (method === 'resources/list') {
      result = { resources: RESOURCES.map(({ uri, name, description, mimeType }) =>
        ({ uri, name, description, mimeType })) };
    } else if (method === 'resources/read') {
      const resource = RESOURCES.find((r) => r.uri === (params && params.uri));
      if (!resource) throw new Error(`unknown resource: ${params && params.uri}`);
      result = { contents: [{ uri: resource.uri, mimeType: resource.mimeType,
        text: typeof resource.text === 'function' ? await resource.text() : resource.text }] };
    } else if (method === 'prompts/list') {
      result = { prompts: PROMPTS.map(({ name, description, arguments: args }) =>
        ({ name, description, arguments: args || [] })) };
    } else if (method === 'prompts/get') {
      const prompt = PROMPTS.find((p) => p.name === (params && params.name));
      if (!prompt) throw new Error(`unknown prompt: ${params && params.name}`);
      result = { description: prompt.description,
        messages: [{ role: 'user', content: { type: 'text',
          text: prompt.text((params && params.arguments) || {}) } }] };
    } else if (method === 'tools/call') {
      const out = await registry.call(params.name, params.arguments || {});
      result = {
        content: [{ type: 'text', text: JSON.stringify(out, null, 2) }],
        ...(out && typeof out === 'object' && !Array.isArray(out) ? { structuredContent: out } : {}),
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

module.exports = { registry, SERVER_INFO, RESOURCES, PROMPTS };
