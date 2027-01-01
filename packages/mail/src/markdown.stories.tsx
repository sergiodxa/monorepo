/**
 * Markdown as an email body: a document with the elements release notes and posts use, and
 * the code block by itself, highlighted and in a language it has no grammar for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Markdown as Format } from "@sdxc/markdown";
import { unwrap } from "@sdxc/result";

import { CodeBlock, Markdown } from "./markdown.js";

/** One of each element a post usually has, so a style that breaks shows in one picture. */
const POST = `## What changed

Alerts now **group by monitor**, and \`uptime check\` prints [the full report](https://example.com/report).

- One email per incident
- A summary when it ends

1. Open the settings
2. Turn grouping on

> Nothing to change if you never touched these settings.

| Plan | Monitors |
| ---- | -------- |
| Free | 5        |
| Pro  | 100      |

---

\`\`\`ts
let report = await check("https://example.com"); // runs once
\`\`\`
`;

export default {
	post: () => <Markdown document={unwrap(Format.parse(POST)).document} />,
	codeBlock: () => (
		<CodeBlock
			language="typescript"
			code={'function greet(name: string) {\n\treturn "Hi " + name;\n}'}
		/>
	),
	codeBlockPlain: () => <CodeBlock code="bun add @sdxc/mail" />,
} satisfies Stories;
