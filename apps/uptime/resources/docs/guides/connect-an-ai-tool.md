---
title: Connect an AI tool
description: Let Claude, ChatGPT or another AI tool read and manage your monitors by signing in, and choose what it may do.
section:
  title: Guides
  order: 2
order: 7
lastUpdated: 2026-12-17
next: ["/docs/guides/add-a-monitor", "/docs/concepts/alerts"]
keywords: ["mcp", "claude", "chatgpt", "agent", "assistant", "permissions"]
---

Uptime works inside AI tools that support remote MCP servers. You sign in once, choose what the tool may do, and ask it things like "which of my sites were down last week?".

## Connect the tool

1. In your AI tool, add a remote MCP server (some tools call it a connector) with this address:

   ```text
   https://uptime.sergiodxa.com/mcp
   ```

2. The tool opens a sign-in page. Sign in with the account you use for Uptime.
3. Review what the tool asks for, remove anything you do not want it to do, and approve.

## What each permission allows

| Permission                                | What the tool can do                                  |
| ----------------------------------------- | ----------------------------------------------------- |
| `monitors:read`                           | See every monitor, its results and the uptime reports |
| `monitors:write`                          | Add and change monitors                               |
| `monitors:delete`                         | Delete monitors                                       |
| `checks:run`                              | Run a check on demand, which counts toward your bill  |
| `alerts:read`, `alerts:write`             | See alerts, or add and change them                    |
| `maintenance:read`, `maintenance:write`   | See maintenance windows, or schedule them             |
| `status-pages:read`, `status-pages:write` | See status pages, or create and edit them             |
| `team:read`                               | See your team's name and who belongs to it            |

A tool works with your own role, so it can do at most what you can do in that team. Inviting people, API keys, billing and your account stay in the dashboard.

## If you belong to several teams

Name the team in your request, such as "list the monitors of my acme team". The tool asks which one you mean when you leave it out.

## Disconnect it

Open your account at [auth.sergiodxa.com](https://auth.sergiodxa.com), open <ui>Authorized apps</ui> and revoke the tool. It loses access within 15 minutes.

## Use an API key instead

A script or a tool without sign-in can send an API key with the `mcp` scope as its bearer token. [Create one](/docs/api/authentication) in your team's API keys.
