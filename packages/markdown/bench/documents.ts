/**
 * The documents the benchmarks read: articles generated at fixed sizes from a seeded
 * generator, and the CommonMark specification's examples. Generating them keeps every
 * run on the same bytes, with the mix of constructs a real article or guide holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";

/** One document a benchmark group reads, named for the size a reader would recognize. */
export interface BenchDocument {
	name: string;
	source: string;
}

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

/**
 * A linear congruential generator: enough variety for prose, and the same
 * sequence on every run and every runtime.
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
 * A sentence of prose with the inline constructs an article mixes in: strong and
 * emphasized words, code spans, links, and now and then a footnote reference.
 *
 * @param next - The generator's next integer
 * @param footnote - The footnote label to reference, when this sentence carries one
 * @returns One sentence, capitalized and ending in a period
 */
function sentence(next: (max: number) => number, footnote?: string): string {
	let length = 8 + next(12);
	let words: string[] = [];
	for (let index = 0; index < length; index++) {
		let word = WORDS[next(WORDS.length)] ?? "word";
		let kind = next(20);
		if (kind === 0) word = `**${word}**`;
		else if (kind === 1) word = `_${word}_`;
		else if (kind === 2) word = `\`${word}()\``;
		else if (kind === 3) word = `[${word}](https://example.com/${word})`;
		words.push(word);
	}

	let text = words.join(" ");
	let suffix = footnote ? `[^${footnote}]` : "";
	return `${text.charAt(0).toUpperCase()}${text.slice(1)}${suffix}.`;
}

/**
 * One section of an article: a heading, prose, and one of the block constructs a
 * guide reaches for, chosen in turn so every size holds all of them.
 *
 * @param next - The generator's next integer
 * @param index - Which section this is, which picks its block construct
 * @returns The section's Markdown
 */
function section(next: (max: number) => number, index: number): string {
	let footnote = index % 4 === 0 ? `n${index}` : undefined;
	let paragraph = () => [1, 2, 3, 4].map(() => sentence(next)).join(" ");
	let blocks = [
		`## Section ${index}: ${sentence(next).slice(0, 30).trim()}`,
		`${sentence(next, footnote)} ${paragraph()}`,
	];

	let kind = index % 6;
	if (kind === 0) blocks.push(["- one item", "- another item", "  - nested", "- last"].join("\n"));
	if (kind === 1) blocks.push("```ts\nlet value = await fetch(url);\nreturn value.json();\n```");
	if (kind === 2)
		blocks.push(
			"| Name | Type | Default |\n| --- | --- | --- |\n| `ttl` | number | `60` |\n| `key` | string | none |",
		);
	if (kind === 3) blocks.push(`> [!NOTE]\n> ${sentence(next)}`);
	if (kind === 4) blocks.push("- [x] Write the handler\n- [ ] Deploy it\n- [ ] Watch the logs");
	if (kind === 5) blocks.push(`1. ${sentence(next)}\n2. ${sentence(next)}\n3. ${sentence(next)}`);

	blocks.push(paragraph());
	if (footnote) blocks.push(`[^${footnote}]: ${sentence(next)}`);

	return blocks.join("\n\n");
}

/**
 * An article of at least `bytes` characters, with frontmatter, a title and as many
 * sections as the size takes.
 *
 * @param bytes - The smallest length the article may have
 * @returns The article's Markdown
 */
export function article(bytes: number): string {
	let next = random(SEED);
	let parts = ["---\ntitle: A generated article\ndate: 2026-12-03\n---", "# A generated article"];
	let length = 0;
	for (let index = 0; length < bytes; index++) {
		let part = section(next, index);
		parts.push(part);
		length += part.length;
	}

	return `${parts.join("\n\n")}\n`;
}

/** One article written twice: with registered tags, and as MDX with components. */
export interface ComponentDocument {
	name: string;
	markdown: string;
	mdx: string;
}

/**
 * An article of at least `bytes` characters where every section uses components: an
 * inline `badge` in a paragraph and a block `callout` holding Markdown. The MDX copy
 * differs only in naming each component the way JSX requires, with a capital letter.
 *
 * @param bytes - The smallest length the article may have
 * @returns The article in both syntaxes
 */
export function componentArticle(bytes: number): Omit<ComponentDocument, "name"> {
	let next = random(SEED);
	let parts = ["# A generated article"];
	let length = 0;
	for (let index = 0; length < bytes; index++) {
		let badge = `Press <badge tone="info">new</badge> to start. ${sentence(next)}`;
		let callout = `<callout type="warning">\n\n${sentence(next)} ${sentence(next)}\n\n</callout>`;
		let part = [section(next, index), badge, callout].join("\n\n");
		parts.push(part);
		length += part.length;
	}

	let markdown = `${parts.join("\n\n")}\n`;
	let mdx = markdown
		.replaceAll("<badge", "<Badge")
		.replaceAll("</badge>", "</Badge>")
		.replaceAll("<callout", "<Callout")
		.replaceAll("</callout>", "</Callout>");

	return { markdown, mdx };
}

/**
 * Every example of the vendored CommonMark specification, one after another: the
 * edge cases of the syntax rather than the shape of real prose.
 *
 * @returns The examples joined into one document
 */
export function specExamples(): string {
	let path = new URL("../../../docs/vendor/commonmark/spec.json", import.meta.url);
	let examples = JSON.parse(readFileSync(path, "utf8")) as { markdown: string }[];

	return examples.map((example) => example.markdown).join("\n\n");
}

/** The sizes a blog post, a guide, a long reference page and a whole docs site come to. */
export const DOCUMENTS: BenchDocument[] = [
	{ name: "1.5 KB post", source: article(1_500) },
	{ name: "12 KB guide", source: article(12_000) },
	{ name: "130 KB reference page", source: article(130_000) },
	{ name: "1 MB of docs", source: article(1_000_000) },
	{ name: "CommonMark spec examples", source: specExamples() },
];

/** Component-heavy articles at the sizes a post and a guide come to. */
export const COMPONENT_DOCUMENTS: ComponentDocument[] = [
	{ name: "1.5 KB post", ...componentArticle(1_500) },
	{ name: "12 KB guide", ...componentArticle(12_000) },
];

/** The references a changelog sentence ends with, cycled so every syntax and form appears. */
const REFERENCES = [
	" (#128)",
	", thanks @ana",
	" in acme/lib#42",
	" since a1b2c3d",
	" (!412)",
	", fixes ENG-381",
	' under ~"needs docs"',
	"",
];

/**
 * An article whose sentences end in GitHub, GitLab and Linear references, about one per
 * sentence, the density of release notes and changelogs.
 *
 * @param bytes - Roughly how large the article should be
 * @returns The article's source
 */
export function referenceArticle(bytes: number): string {
	let index = 0;
	return article(bytes).replace(/\.(?=\s)/gu, () => {
		let reference = REFERENCES[index % REFERENCES.length] ?? "";
		index += 1;
		return `${reference}.`;
	});
}

/** Reference-heavy articles at the sizes a post, a guide and a long page come to. */
export const REFERENCE_DOCUMENTS: BenchDocument[] = [
	{ name: "1.5 KB post", source: referenceArticle(1_500) },
	{ name: "12 KB guide", source: referenceArticle(12_000) },
	{ name: "130 KB reference page", source: referenceArticle(130_000) },
];
