/**
 * The same step written for two frameworks, in two sets of tabs that switch together, and a set
 * with more tabs than a phone fits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { CodeBlock } from "../components/code-block.js";

import { CodeTabs } from "./code-tabs.js";

/** The copy strings every block carries. */
const LABELS = { copy: "Copy code", copied: "Copied" };

/** The files the first set shows, one per framework. */
const ROUTES = {
	remix: `import { route } from "remix/fetch-router";

export const routes = route({
	home: "/",
	monitors: "/monitors/:id",
});`,
	hono: `import { Hono } from "hono";

let app = new Hono();
app.get("/", (c) => c.text("Up"));

export default app;`,
};

/** The files the second set shows, one per framework. */
const ENTRIES = {
	remix: `import { createRouter } from "remix/fetch-router";

export default createRouter();`,
	hono: `import app from "./app";

export default { fetch: app.fetch };`,
};

/** One request to the same endpoint in every language the docs cover. */
const CLIENTS = [
	{ value: "curl", label: "curl", language: "sh", code: "curl https://api.acme.com/v1/monitors" },
	{
		value: "ts",
		label: "TypeScript",
		language: "ts",
		code: `let monitors = await acme.monitors.list();`,
	},
	{
		value: "python",
		label: "Python",
		language: "python",
		code: `monitors = acme.monitors.list()`,
	},
	{ value: "go", label: "Go", language: "go", code: `monitors, err := acme.Monitors.List(ctx)` },
	{ value: "ruby", label: "Ruby", language: "ruby", code: `monitors = Acme::Monitor.list` },
	{ value: "php", label: "PHP", language: "php", code: `$monitors = $acme->monitors->all();` },
	{
		value: "rust",
		label: "Rust",
		language: "rust",
		code: `let monitors = acme.monitors().list().await?;`,
	},
];

/** Props accepted by {@link FrameworkTabs}. */
interface FrameworkTabsProps {
	file: { remix: string; hono: string };
	code: { remix: string; hono: string };
}

/** One set of tabs; two on a page show them switching together. */
function FrameworkTabs(handle: Handle<FrameworkTabsProps>) {
	return () => {
		let { file, code } = handle.props;
		return (
			<CodeTabs syncKey="framework" persist="none" selected="remix">
				<CodeTabs.List aria-label="Framework">
					<CodeTabs.Tab value="remix">Remix</CodeTabs.Tab>
					<CodeTabs.Tab value="hono">Hono</CodeTabs.Tab>
				</CodeTabs.List>
				<CodeTabs.Panels>
					<CodeTabs.Panel value="remix">
						<CodeBlock language="ts" code={code.remix} labels={LABELS}>
							<CodeBlock.Header>
								<CodeBlock.Title>{file.remix}</CodeBlock.Title>
								<CodeBlock.Copy />
							</CodeBlock.Header>
						</CodeBlock>
					</CodeTabs.Panel>
					<CodeTabs.Panel value="hono">
						<CodeBlock language="ts" code={code.hono} labels={LABELS}>
							<CodeBlock.Header>
								<CodeBlock.Title>{file.hono}</CodeBlock.Title>
								<CodeBlock.Copy />
							</CodeBlock.Header>
						</CodeBlock>
					</CodeTabs.Panel>
				</CodeTabs.Panels>
			</CodeTabs>
		);
	};
}

export default {
	switchTogether: () => (
		<div mix={vstack({ gap: 6, align: "stretch" })}>
			<FrameworkTabs file={{ remix: "app/routes.ts", hono: "src/index.ts" }} code={ROUTES} />
			<FrameworkTabs file={{ remix: "app/router.ts", hono: "src/worker.ts" }} code={ENTRIES} />
		</div>
	),
	manyTabs: () => (
		<CodeTabs>
			<CodeTabs.List aria-label="Language">
				{CLIENTS.map((client) => (
					<CodeTabs.Tab key={client.value} value={client.value}>
						{client.label}
					</CodeTabs.Tab>
				))}
			</CodeTabs.List>
			<CodeTabs.Panels>
				{CLIENTS.map((client) => (
					<CodeTabs.Panel key={client.value} value={client.value}>
						<CodeBlock language={client.language} code={client.code} labels={LABELS} />
					</CodeTabs.Panel>
				))}
			</CodeTabs.Panels>
		</CodeTabs>
	),
} satisfies Stories;
