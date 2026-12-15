/**
 * The source every highlighting benchmark reads: a short block per language, repeated to the
 * size a row names, and a blog post whose fences use those blocks. Each block holds `<`, `>`
 * and `&`, so a library that skips escaping fails the suite's check.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Forty lines of TypeScript: imports, generics, a class, template literals, a regex and comments. */
const TYPESCRIPT = `import type { Request, Response } from "./http.js";
import { parse, stringify } from "./format.js";

/**
 * Caches a response by its request's URL, for at most \`ttl\` seconds.
 */
export interface Entry<T extends object = Record<string, unknown>> {
	value: T;
	expires: number;
	tags: readonly string[];
}

const DEFAULT_TTL = 60 * 5;
const PATTERN = /^\\/posts\\/(?<slug>[a-z0-9-]+)$/i;

export class Cache<T extends object> {
	#entries = new Map<string, Entry<T>>();

	constructor(private readonly ttl: number = DEFAULT_TTL) {}

	get(key: string): T | undefined {
		let entry = this.#entries.get(key);
		if (!entry || entry.expires < Date.now()) return undefined;
		return entry.value;
	}

	set(key: string, value: T, tags: string[] = []): void {
		// Entries expire together when their tags are purged.
		this.#entries.set(key, { value, expires: Date.now() + this.ttl * 1_000, tags });
	}
}

export async function handle(request: Request, cache: Cache<Response>): Promise<Response> {
	let match = PATTERN.exec(new URL(request.url).pathname);
	if (match?.groups === undefined && request.method !== "GET") {
		return new Response(\`Not found: \${request.url}\`, { status: 404 });
	}
	let cached = cache.get(request.url) ?? (await fetch(request));
	return cached.ok && cached.status >= 200 ? cached : new Response(null, { status: 502 });
}
`;

/** Thirty lines of a TSX component: props, JSX with attributes, expressions and a map. */
const TSX = `import type { Handle } from "remix/component";

interface Props {
	items: Array<{ id: string; title: string; done: boolean }>;
	filter?: "all" | "done" | "open";
}

/** A list of tasks, filtered by their state. */
export function TaskList(handle: Handle<Props>) {
	return () => {
		let { items, filter = "all" } = handle.props;
		let visible = items.filter((item) => filter === "all" || (filter === "done") === item.done);
		return (
			<section class="tasks" aria-label="Tasks">
				<h2>{visible.length} of {items.length} tasks</h2>
				{visible.length > 0 && items.length < 100 ? (
					<ul>
						{visible.map((item) => (
							<li key={item.id} data-done={item.done ? "true" : undefined}>
								<input type="checkbox" checked={item.done} />
								<span>{item.title}</span>
							</li>
						))}
					</ul>
				) : (
					<p>Nothing to show &mdash; add a task.</p>
				)}
			</section>
		);
	};
}
`;

/** Thirty lines of CSS: custom properties, nesting-free selectors, media queries and comments. */
const CSS = `/* Layout for the article page & its sidebar */
:root {
	--accent: #0b5fff;
	--gap: clamp(1rem, 2vw + 0.5rem, 2.5rem);
}

body > main.article,
.article[data-theme="dark"] {
	display: grid;
	grid-template-columns: minmax(0, 1fr) 18rem;
	gap: var(--gap);
	font: 400 1.0625rem/1.6 system-ui, -apple-system, sans-serif;
}

.article a:hover,
.article a:focus-visible {
	color: color-mix(in oklch, var(--accent) 80%, black);
	text-decoration-thickness: 2px;
}

@media (max-width: 48em) and (prefers-reduced-motion: no-preference) {
	.article > aside {
		display: none !important;
	}
}

@keyframes fade-in {
	from { opacity: 0; transform: translateY(4px); }
	to { opacity: 1; transform: none; }
}
`;

/** Twenty-five lines of HTML: a document head, attributes, entities, a comment and inline script. */
const HTML = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>Notes &amp; Drafts</title>
		<link rel="stylesheet" href="/styles.css?v=2" />
	</head>
	<body class="page">
		<!-- The header repeats on every page -->
		<header>
			<nav aria-label="Main">
				<a href="/" class="brand">Home</a>
				<a href="/archive?year=2026&amp;month=12">Archive</a>
			</nav>
		</header>
		<main id="content">
			<h1 data-id="42">Writing &lt;code&gt; in posts</h1>
			<p>Use <code>&lt;pre&gt;</code> for blocks &gt; one line.</p>
			<img src="/a.png" alt="A diagram" width="640" height="360" loading="lazy" />
		</main>
		<script type="module">
			document.querySelector("main").dataset.ready = "true";
		</script>
	</body>
</html>
`;

/** Twenty-five lines of shell: variables, quoting, a heredoc-free loop, pipes and redirects. */
const BASH = `#!/usr/bin/env bash
set -euo pipefail

# Build every package and report the ones that failed.
ROOT="$(cd "$(dirname "\${BASH_SOURCE[0]}")/.." && pwd)"
FAILED=()

for dir in "$ROOT"/packages/*/; do
	name=$(basename "$dir")
	if [[ -f "$dir/package.json" ]] && ! bun run --cwd "$dir" build > /dev/null 2>&1; then
		FAILED+=("$name")
		echo "error: $name failed" >&2
	fi
done

if (( \${#FAILED[@]} > 0 )); then
	printf '%s\\n' "\${FAILED[@]}" | sort | tee failed.txt
	exit 1
fi

export NODE_ENV=production
curl -fsSL "https://example.com/hooks?build=$GITHUB_SHA&ok=1" -o /dev/null && echo "done"
`;

/**
 * The source of each language a row reads, by the name a fence writes.
 */
export const BLOCKS = { ts: TYPESCRIPT, tsx: TSX, css: CSS, html: HTML, sh: BASH } as const;

/**
 * A block repeated to at least `lines` lines and cut there, flattened so a scan reads a flat
 * string as a file read would hand it over.
 *
 * @param block - The source to repeat
 * @param lines - How many lines the result has
 * @returns The repeated source, ending without a newline
 */
export function repeatToLines(block: string, lines: number): string {
	let rows = block.split("\n");
	let copies = Math.ceil(lines / rows.length) + 1;
	let text = Array.from({ length: copies }, () => block)
		.join("")
		.split("\n")
		.slice(0, lines)
		.join("\n");
	return flat(text);
}

/**
 * A JSON document of `records` API records, pretty-printed as a fixture file is, with
 * strings that carry `&`, `<` and `>`.
 *
 * @param records - How many records the array holds
 * @returns The document's text
 */
export function jsonDocument(records: number): string {
	let items = Array.from({ length: records }, (_, index) => ({
		id: `post-${index}`,
		title: `Post ${index} <draft> & notes`,
		published: index % 3 !== 0,
		views: index * 37,
		rating: (index % 50) / 10,
		tags: ["remix", "cloudflare", index % 2 === 0 ? "typescript" : null],
		author: { name: "Ada", url: `https://example.com/a?id=${index}&ref=feed` },
	}));
	return JSON.stringify({ total: records, items }, null, 2);
}

/**
 * A blog post with prose between fences in every language the rows cover, about the size of
 * a long technical article.
 *
 * @returns The post's Markdown source
 */
export function post(): string {
	let sections = Object.entries(BLOCKS).map(
		([language, block]) =>
			`## Working with ${language}\n\nThe example below shows a *typical* file, with [a link](https://example.com) and \`inline code\`.\n\n\`\`\`${language}\n${block}\`\`\`\n`,
	);
	let json = `\`\`\`json\n${jsonDocument(4)}\n\`\`\`\n`;
	return flat(
		`# Highlighting every fence\n\nAn introduction paragraph.\n\n${[...sections, json, ...sections].join("\n")}`,
	);
}

/**
 * Copies a string through `JSON`, which hands back a flat string rather than the rope a
 * concatenation builds, so every library reads the same representation.
 */
function flat(text: string): string {
	return JSON.parse(JSON.stringify(text)) as string;
}
