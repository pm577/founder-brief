# Relay in Claude Desktop

Relay's MCP server runs at `/api/mcp` (stateless Streamable HTTP). With no founder set it serves the Contoso Robotics stage demo (Alex Morgan's top 3 cards).

1. `npm run dev` (port 3000).
2. Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "relay": { "command": "npx", "args": ["-y", "mcp-remote", "http://localhost:3000/api/mcp"] }
  }
}
```

3. Quit and reopen Claude Desktop (Cmd+Q). Ask: "What should I know this week?"
4. Optional: save `SKILL.md` as a skill so Claude presents the cards the Relay way.

If `MCP_TOKEN` is set, add `"--header", "Authorization: Bearer ${RELAY_TOKEN}"` to args and `"env": { "RELAY_TOKEN": "..." }` locally. Never commit the token.
