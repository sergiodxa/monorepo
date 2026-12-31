/**
 * Code with the lines a change adds, a terminal session, a numbered diff that scrolls sideways, and
 * text in no language, with the copy button over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CodeBlock } from "./code-block.js";

/** A build configuration with two lines a step of a guide adds. */
const CONFIG = `import { defineConfig } from "vite";
import { remix } from "remix/vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
	plugins: [remix(), cloudflare()],
});`;

/** Two commands with the output of the first between them. */
const SESSION = `$ bun add @cloudflare/vite-plugin
installed @cloudflare/vite-plugin@1.14.0
$ bun run dev`;

/** A function before and after a fix, with lines too long for a phone. */
const DIFF = `export async function checkMonitor(monitor: Monitor, signal: AbortSignal): Promise<CheckResult> {
	let started = performance.now();
	let response = await fetch(monitor.url);
	let response = await fetch(monitor.url, { signal, redirect: "manual", cache: "no-store" });
	return { status: response.status, latency: performance.now() - started };
}`;

/** The copy button's strings. */
const LABELS = { copy: "Copy code", copied: "Copied" };

export default {
	fileWithAddedLines: () => (
		<CodeBlock language="ts" code={CONFIG} add={[3, 6]} labels={LABELS}>
			<CodeBlock.Header>
				<CodeBlock.Title>vite.config.ts</CodeBlock.Title>
				<CodeBlock.Copy />
			</CodeBlock.Header>
		</CodeBlock>
	),
	terminal: () => (
		<CodeBlock language="sh" code={SESSION} labels={LABELS}>
			<CodeBlock.Header>
				<CodeBlock.Title>Terminal</CodeBlock.Title>
				<CodeBlock.Copy />
			</CodeBlock.Header>
		</CodeBlock>
	),
	numberedDiff: () => (
		<CodeBlock
			language="ts"
			code={DIFF}
			remove={[3]}
			add={[4]}
			highlight={[5]}
			lineNumbers
			labels={LABELS}
		/>
	),
	plainText: () => (
		<CodeBlock
			code={"User-agent: *\nAllow: /\nSitemap: https://acme.com/sitemap.xml"}
			labels={LABELS}
		/>
	),
} satisfies Stories;
