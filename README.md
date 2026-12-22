# adapt2us-mcp

**ADAPT2US inside your AI assistant.** An MCP (Model Context Protocol)
server that gives Claude, ChatGPT, Cursor, VS Code and any MCP client
live access to the ADAPT2US platform — no API key, MIT licensed.

[ADAPT2US](https://adapt2us.com) is three things at once:

- a **software platform** (Workspace, CRM, Hosting, Investigate, Bible,
  Mail — each available individually under one account)
- an **operating field-services business** (pressure washing,
  landscaping, RV repair, mobile mechanic)
- the **Great American Business Wall**, where businesses pay for listing
  and visibility and 20% of eligible sales funds ministries
  (10% One True Vine + 10% Prodigal Farm — jobs, sobriety, people off
  the streets)

One Brand. Many Solutions. One Mission.

## Quick start

### Claude Code

```bash
claude mcp add adapt2us -- npx -y adapt2us-mcp
```

### Cursor / VS Code / Claude Desktop

```json
{
  "mcpServers": {
    "adapt2us": {
      "command": "npx",
      "args": ["-y", "adapt2us-mcp"]
    }
  }
}
```

Then ask: *"Who's on the Great American Business Wall?"*,
*"How do I join the Wall?"*, *"What field services does ADAPT2US offer?"*,
*"What does John three sixteen say?"*

## Tools

| Tool | What it does |
| --- | --- |
| `about_adapt2us` | The platform, field services, and the Wall |
| `wall_bricks` | Live numbered Wall listings + next brick |
| `wall_featured` | Featured sponsors by category |
| `wall_join_info` | Tiers, prices, how to join |
| `field_services` | Services offered + quote link |
| `list_products` | Software products and where they live |
| `open_source_packages` | ADAPT2US MIT packages on npm/GitHub |
| `bible_passage` | Scripture by forgiving reference, 11 open versions |
| `bible_search` | Full-text scripture search |
| `company_info` | Mission, ministries, contact, model |
| `adapt2us_system` | Endpoints, safety model, BYOK, limits |
| `setup_guide` | Install snippet per MCP client |
| `openapi_discovery` | Bundled OpenAPI 3.1 (verified public GETs only) |
| `mcp_discovery` | Registry name, packages, resources, prompts |
| `wall_lookup` | One Wall brick by domain or number |
| `product_info` | One product by name |
| `bible_versions` | 11 open versions |
| `bible_parse_reference` | Normalize a reference, no fetch |

18 tools, all read-only (`readOnlyHint`) — this server cannot join the
Wall, take payment, submit a quote, or change an account. Also exposes
resources (`adapt2us://about`, `adapt2us://openapi.json`,
`adapt2us://setup`, `adapt2us://wall/join`) and prompts
(`join_the_wall`, `request_field_service_quote`, `bible_study`).

`openapi.json` is bundled for OpenAPI import/discovery (e.g.
`adapt2us-agent-connector`'s `registerOpenAPI`, GET-only by default).
It is not yet hosted at `adapt2us.com/openapi.json`.

## Configuration

- `ADAPT2US_API` — override the site API base (default
  `https://adapt2us.com`)
- `ADAPT2US_BIBLE_API` — override the Bible API base (default
  `https://bible.adapt2us.com`)

## Related packages

- [`adapt2us-bible-mcp`](https://www.npmjs.com/package/adapt2us-bible-mcp) — scripture-only MCP server
- [`adapt2us-bible-ref`](https://www.npmjs.com/package/adapt2us-bible-ref) — forgiving reference parser
- [`adapt2us-bible-search`](https://www.npmjs.com/package/adapt2us-bible-search) — offline verse search
- [`adapt2us-agent-connector`](https://www.npmjs.com/package/adapt2us-agent-connector) — minimal agent tool registry

## License

MIT.
