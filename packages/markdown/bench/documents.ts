/**
 * The documents the benchmarks read, generated at fixed sizes from a seeded generator so
 * every run reads the same bytes. They hold the constructs a guide mixes, written the way
 * every compared library renders to the same HTML: loose lists, no footnotes or alerts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

const WORDS = [
	"request",
	"cache",
	"worker",
	"the",
	"a",
	"route",
	"response",
	"header",
	"and",
	"stream",
	"of",
	"database",
	"query",
	"to",
	"session",
	"token",
	"is",
	"render",
	"component",
	"with",
	"server",
	"client",
	"in",
	"deploy",
	"queue",
	"for",
	"event",
	"handler",
	"value",
	"returns",
];

/** The seed every generated article starts from, so a run reads the same bytes as the last. */
const SEED = 20_261_203;

/** The frontmatter a post opens with: strings, a nested map, a list, a boolean and a number. */
export const FRONTMATTER = [
	"---",
	"title: Caching responses at the edge",
	"description: How a worker keeps a response warm, and when it lets go of it.",
	"author:",
	"  name: Ana Lopez",
	"  url: https://example.com/ana",
	"tags:",
	"  - cache",
	"  - workers",
	"  - http",
	"draft: false",
	"readingTime: 7",
	"series: edge",
	"---",
].join("\n");

/**
 * A linear congruential generator: enough variety for prose, and the same sequence on
 * every run and every runtime.
 *
 * @param seed - Where the sequence starts
 * @returns A function answering the next integer below `max`
 */
function random(seed: number): (max: number) => number {
	let state = seed;
	return (max) => {
		state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
		return state % max;
	};
}

/**
 * Wraps one word in the inline construct `kind` picks, or leaves it plain: strong,
 * emphasis, nested emphasis, code, links, images, strikethrough and an escaped ampersand.
 */
function inline(word: string, kind: number): string {
	if (kind === 0) return `**${word}**`;
	if (kind === 1) return `_${word}_`;
	if (kind === 2) return `\`${word}()\``;
	if (kind === 3) return `[${word}](https://example.com/${word})`;
	if (kind === 4) return `~~${word}~~`;
	if (kind === 5) return `${word} & ${word}`;
	if (kind === 6) return `*${word} **${word}***`;
	if (kind === 7) return `![${word}](https://example.com/${word}.png "${word}")`;
	return word;
}

/**
 * @param next - The generator's next integer
 * @returns One sentence, capitalized and ending in a period
 */
function sentence(next: (max: number) => number): string {
	let length = 8 + next(12);
	let words: string[] = [];
	for (let index = 0; index < length; index++) {
		words.push(inline(WORDS[next(WORDS.length)] ?? "word", next(24)));
	}

	let text = words.join(" ");
	return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

/**
 * One section of an article: a heading, prose, and one of the block constructs a guide
 * reaches for, chosen in turn so every size holds all of them.
 *
 * @param next - The generator's next integer
 * @param index - Which section this is, which picks its block construct
 * @returns The section's Markdown
 */
function section(next: (max: number) => number, index: number): string {
	let paragraph = () => [1, 2, 3, 4].map(() => sentence(next)).join(" ");
	let blocks = [`## Section ${index}: ${sentence(next).slice(0, 30).trim()}`, paragraph()];

	let kind = index % 6;
	if (kind === 0) {
		blocks.push(
			`- ${sentence(next)}\n\n- ${sentence(next)}\n\n  - ${sentence(next)}\n\n  - nested\n\n- last`,
		);
	}
	if (kind === 1) {
		blocks.push(
			"```ts\nlet value = await fetch(url);\nif (value.status < 400 && ok) return value.json();\n```",
		);
	}
	if (kind === 2) {
		blocks.push(
			"| Name | Type | Default |\n| --- | --- | --- |\n| `ttl` | number | `60` |\n| `key` | string | none |",
		);
	}
	if (kind === 3) blocks.push(`> ${sentence(next)}\n> ${sentence(next)}`);
	if (kind === 4) blocks.push(`### ${sentence(next).slice(0, 20).trim()}\n\n${paragraph()}\n\n---`);
	if (kind === 5)
		blocks.push(`1. ${sentence(next)}\n\n2. ${sentence(next)}\n\n3. ${sentence(next)}`);

	blocks.push(paragraph());
	return blocks.join("\n\n");
}

/**
 * An article of at least `bytes` characters, a title and as many sections as the size
 * takes; `extra` appends Markdown to every section.
 *
 * @param bytes - The smallest length the article may have
 * @param extra - Markdown appended to every section, such as components
 * @returns The article's Markdown, flattened as a file read would hand it over
 */
export function article(bytes: number, extra = ""): string {
	let next = random(SEED);
	let parts = ["# A generated article"];
	let length = 0;
	for (let index = 0; length < bytes; index++) {
		let part = `${section(next, index)}${extra}`;
		parts.push(part);
		length += part.length;
	}

	return JSON.parse(JSON.stringify(`${parts.join("\n\n")}\n`)) as string;
}

/**
 * The same article with an inline `badge` and a block `callout` holding Markdown in every
 * section: written with this package's registered tags, and as MDX with capitalized names.
 *
 * @param bytes - The smallest length the article may have
 * @returns The article in both syntaxes
 */
export function componentArticle(bytes: number): { markdown: string; mdx: string } {
	let extra =
		'\n\nPress <badge tone="info">new</badge> to start.\n\n<callout type="warning">\n\nMind the **cache** here.\n\n</callout>';
	let markdown = article(bytes, extra);
	let mdx = markdown
		.replaceAll("<badge", "<Badge")
		.replaceAll("</badge>", "</Badge>")
		.replaceAll("<callout", "<Callout")
		.replaceAll("</callout>", "</Callout>");

	return { markdown, mdx };
}
