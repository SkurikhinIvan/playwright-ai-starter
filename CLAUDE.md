# CLAUDE.md

@AGENTS.md

## Claude Code specifics

- Agents are in `.claude/agents/`, slash commands in `.claude/commands/`. Both are generated from `ai/` by `npm run agents:build`; edit the sources, not these files.
- The `playwright-test` MCP server is configured in `.mcp.json` and allowed in `.claude/settings.json`.
- For framework work (not the user's app), read @CONTRIBUTING.md.
