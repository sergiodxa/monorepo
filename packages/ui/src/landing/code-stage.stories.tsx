/**
 * Code on a landing: a numbered slab, a raised card, a terminal with a command's output, and files
 * behind tabs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CodeStage } from "./code-stage.js";

/** The snippet the slab numbers, one string so each line gets its own counter. */
const SNIPPET = `import { createMonitor } from "@beacon/sdk";

let monitor = createMonitor({
	url: "https://api.example.com/health",
	every: "30s",
	regions: ["iad", "fra", "sin"],
});

monitor.on("down", (incident) => incident.page("on-call"));`;

/** A second file for the tabs, in a different language. */
const CONFIG = `{
	"team": "payments",
	"escalateAfter": "5m",
	"channels": ["email", "slack"]
}`;

/** What the command prints when every region answers. */
const OUTPUT = `$ beacon check https://api.example.com
iad  200  84 ms
fra  200  112 ms
sin  200  196 ms
3 of 3 regions up`;

export default {
	numberedSlab: () => (
		<CodeStage variant="slab" language="ts" lineNumbers>
			<CodeStage.Header>
				<CodeStage.Title>monitor.ts</CodeStage.Title>
			</CodeStage.Header>
			<CodeStage.Body>{SNIPPET}</CodeStage.Body>
		</CodeStage>
	),
	card: () => (
		<CodeStage>
			<CodeStage.Header>
				<CodeStage.Title>install.sh</CodeStage.Title>
			</CodeStage.Header>
			<CodeStage.Body>npm add @beacon/cli</CodeStage.Body>
		</CodeStage>
	),
	terminal: () => (
		<CodeStage variant="terminal">
			<CodeStage.Header>
				<CodeStage.Title>~</CodeStage.Title>
			</CodeStage.Header>
			<CodeStage.Body>{OUTPUT}</CodeStage.Body>
		</CodeStage>
	),
	fileTabs: () => (
		<CodeStage name="files">
			<CodeStage.Header>
				<CodeStage.Tabs>
					<CodeStage.Tab value="monitor" defaultChecked>
						monitor.ts
					</CodeStage.Tab>
					<CodeStage.Tab value="config">beacon.json</CodeStage.Tab>
				</CodeStage.Tabs>
			</CodeStage.Header>
			<CodeStage.Panels>
				<CodeStage.Panel value="monitor" language="ts">
					{SNIPPET}
				</CodeStage.Panel>
				<CodeStage.Panel value="config" language="json">
					{CONFIG}
				</CodeStage.Panel>
			</CodeStage.Panels>
		</CodeStage>
	),
} satisfies Stories;
