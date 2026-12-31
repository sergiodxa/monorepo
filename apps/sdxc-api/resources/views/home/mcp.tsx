/**
 * How an agent connects over MCP: the endpoint, a shell line and the configuration two clients
 * read, with what an unpaid tool call answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { font } from "@sdxc/u/typography";

import { SITE_ORIGIN } from "~/config/site";
import {
	INLINE_CODE,
	LINK,
	PRE,
	SECTION,
	SECTION_HEADING,
	SECTION_LEAD,
} from "~/resources/views/home/styles";

/**
 * Cursor / Claude Desktop config: first-party mcp-bridge at the Streamable HTTP
 * endpoint. Public samples omit operator credentials.
 */
const MCP_BRIDGE_JSON = `{
  "mcpServers": {
    "sdxc-api": {
      "command": "npx",
      "args": [
        "-y",
        "@sdxc/mcp@latest",
        "${SITE_ORIGIN}/mcp"
      ]
    }
  }
}`;

/** Same bridge via Bun. */
const MCP_BRIDGE_BUN_JSON = `{
  "mcpServers": {
    "sdxc-api": {
      "command": "bunx",
      "args": [
        "@sdxc/mcp@latest",
        "${SITE_ORIGIN}/mcp"
      ]
    }
  }
}`;

/** Stdio smoke from a shell. */
const MCP_BRIDGE_SHELL = `npx -y @sdxc/mcp@latest ${SITE_ORIGIN}/mcp`;

/** Mono label above a sample block. */
const SAMPLE_LABEL = [
	font("mono"),
	raw({
		margin: "0 0 0.5rem",
		fontSize: "0.85rem",
		color: "var(--apis-ink-soft)",
	}),
];

/**
 * Renders the `#mcp` section the hero's first button lands on.
 *
 * @returns The render function producing the section.
 */
export default function Mcp() {
	return () => (
		<section id="mcp" mix={SECTION} aria-labelledby="mcp-heading">
			<h2 id="mcp-heading" mix={SECTION_HEADING}>
				Connect over MCP
			</h2>
			<p mix={SECTION_LEAD}>
				Handshake-era agents (Cursor, Claude Desktop) speak an older MCP revision. Point{" "}
				<code mix={INLINE_CODE}>mcp-bridge</code> from{" "}
				<a href="https://www.npmjs.com/package/@sdxc/mcp" mix={LINK}>
					@sdxc/mcp
				</a>{" "}
				at the Streamable HTTP endpoint. Tool names match the catalog ids.
			</p>

			<p mix={SAMPLE_LABEL}>Endpoint</p>
			<pre mix={PRE}>
				<code>{`${SITE_ORIGIN}/mcp`}</code>
			</pre>

			<p mix={[SAMPLE_LABEL, raw({ marginBlockStart: "1.5rem" })]}>Shell</p>
			<pre mix={PRE}>
				<code>{MCP_BRIDGE_SHELL}</code>
			</pre>

			<p mix={[SAMPLE_LABEL, raw({ marginBlockStart: "1.5rem" })]}>Cursor / Claude Desktop (npx)</p>
			<pre mix={PRE}>
				<code>{MCP_BRIDGE_JSON}</code>
			</pre>

			<p mix={[SAMPLE_LABEL, raw({ marginBlockStart: "1.5rem" })]}>
				Cursor / Claude Desktop (bunx)
			</p>
			<pre mix={PRE}>
				<code>{MCP_BRIDGE_BUN_JSON}</code>
			</pre>

			<p mix={[raw({ margin: "1.25rem 0 0", color: "var(--apis-ink-soft)", fontSize: "0.95rem" })]}>
				Unpaid <code mix={INLINE_CODE}>tools/call</code> answers HTTP 402 with the same x402 headers
				as <code mix={INLINE_CODE}>POST /v1/…</code>. Your MCP client needs an x402-aware wallet or
				bridge to settle.
			</p>
		</section>
	);
}
