/**
 * The `runtime-showcase` tag: one request handler written against `Request` and
 * `Response`, shown as the entry file of each runtime it serves unchanged. Only the lines
 * that hand the handler to the runtime differ from tab to tab, which is the whole point.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { CodeStage } from "@sdxc/ui/landing";

import type { MarkdownProps } from "~/resources/components/markdown-props";

/** The handler every tab serves: three packages, and nothing that belongs to a runtime. */
const HANDLER = `async function handle(request: Request) {
	let parsed = Markdown.parse(await request.text());
	if (isFailure(parsed)) {
		let line = parsed.error.position?.start.line;
		return badRequest({ error: parsed.error.message, line });
	}

	return ok({ frontmatter: parsed.data.frontmatter });
}`;

/** The imports every tab opens with. */
const IMPORTS = `import { Markdown } from "@sdxc/markdown";
import { badRequest, ok } from "@sdxc/response";
import { isFailure } from "@sdxc/result";`;

/** Each runtime's entry file: the shared handler, then the line that serves it. */
const RUNTIMES: readonly { label: string; content: string }[] = [
	{
		label: "Workers",
		content: `${IMPORTS}\n\n${HANDLER}\n\nexport default { fetch: handle };`,
	},
	{
		label: "Bun",
		content: `${IMPORTS}\n\n${HANDLER}\n\nBun.serve({ port: 3000, fetch: handle });`,
	},
	{
		label: "Deno",
		content: `${IMPORTS}\n\n${HANDLER}\n\nDeno.serve({ port: 3000 }, handle);`,
	},
	{
		label: "Node",
		content: `import { createRequestListener } from "@remix-run/node-fetch-server";\nimport { createServer } from "node:http";\n${IMPORTS}\n\n${HANDLER}\n\ncreateServer(createRequestListener(handle)).listen(3000);`,
	},
];

/**
 * Renders the stage in a thin brand-tinted frame, so the window reads as one object when
 * a split bleeds it past the column and the viewport cuts its far edge.
 */
export default function RuntimeShowcase(_handle: Handle<MarkdownProps>) {
	return () => (
		<div
			mix={[
				raw({
					padding: "0.25rem",
					borderRadius: "calc(var(--ui-landing-radius-frame, 0.75rem) + 0.25rem)",
					backgroundColor: "color-mix(in oklch, var(--ui-brand-bg-solid) 7%, transparent)",
					boxShadow:
						"inset 0 0 0 1px color-mix(in oklch, var(--ui-brand-bg-solid) 12%, transparent)",
				}),
			]}
		>
			<CodeStage
				name="runtime-showcase"
				aria-label="One handler on four runtimes"
				language="ts"
				lineNumbers
			>
				<CodeStage.Header>
					<CodeStage.Tabs>
						{RUNTIMES.map((runtime, index) => (
							<CodeStage.Tab value={runtime.label} defaultChecked={index === 0}>
								{runtime.label}
							</CodeStage.Tab>
						))}
					</CodeStage.Tabs>
				</CodeStage.Header>
				<CodeStage.Panels>
					{RUNTIMES.map((runtime) => (
						<CodeStage.Panel value={runtime.label}>{runtime.content}</CodeStage.Panel>
					))}
				</CodeStage.Panels>
			</CodeStage>
		</div>
	);
}
