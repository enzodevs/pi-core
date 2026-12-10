# Pi 1.9.0 reconciliation

All four Pi development pins advance from 1.8.0 to 1.9.0. The 1.x peer ranges and Node >=22.19.0 requirement stay unchanged. The lockfile changes only Pi's own packages.

- **Codemode:** The shorter `codemode` description, the new `codemode` system prompt section, `api()` lookup and `inlineBudget` defaulting to 0 are upstream prompt changes. pi-core tools keep their names and schemas, and the local codemode integration tests still pass without code changes.
- **Tool metadata:** `pi.getAllTools()` now also reports `outputSchema`. The footer and context inspector read only names and existing fields, so they need no patch.
- **Providers, models and MCP:** Google AI Ultra sign-in, model labels/ranking and the MCP fixes need no pi-core change; pi-core registers no MCP tools with `direct` exposure.
