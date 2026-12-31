/**
 * A block of code of a post: named by its file, a title or a shell, with lines marked, and with a
 * line too wide for the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CodeFence } from "~/resources/components/code-fence";

const CODE = `let router = createRouter();\n\nrouter.get("/", () => new Response("Hello"));\n\nexport default router;`;

export default {
	file: () => <CodeFence content={CODE} language="ts" path="app/router.ts" />,
	title: () => <CodeFence content={CODE} language="ts" title="The smallest router" />,
	shell: () => <CodeFence content="bun add remix" language="sh" />,
	plain: () => <CodeFence content="No language, no name." />,
	markedLines: () => (
		<CodeFence
			content={CODE}
			language="ts"
			path="app/router.ts"
			highlight={[1]}
			add={[3]}
			remove={[5]}
		/>
	),
	wideLine: () => (
		<CodeFence
			content={`fetch("https://example.com/a/very/long/address/with/many/segments?and=a&query=string", { method: "POST", headers: { accept: "text/html" } });`}
			language="js"
			path="app/services/a-folder/with-a-long-name/and-a-file-with-a-longer-one.js"
		/>
	),
} satisfies Stories;
