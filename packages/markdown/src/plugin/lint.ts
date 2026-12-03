/**
 * A content linter over a parsed document: code without a language, skipped heading
 * levels, missing alternative text, empty links, undefined references, and fragments that
 * point at nothing. Each problem carries its node's position, so CI names the line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

import { Slugger } from "../lib/slug.js";
import { toPlainText } from "../plain/index.js";

/** The rules `lint` runs unless `options.rules` turns them off. */
export type LintRule =
	| "code-language"
	| "heading-increment"
	| "single-h1"
	| "image-alt"
	| "empty-link"
	| "broken-anchor"
	| "duplicate-id"
	| "undefined-reference";

/** One finding. `rule` is the built-in or custom rule name a caller turns off to silence it. */
export interface LintProblem {
	rule: string;
	message: string;
	position: Markdown.Position;
}

/**
 * Records a problem for the rule being run, at the node it was handed unless the rule
 * names a narrower or wider span.
 */
export interface LintReport {
	(message: string, position?: Markdown.Position): void;
}

/** A rule of the caller's own, run once on every node in document order, the document included. */
export interface LintCustomRule {
	(node: Markdown.Node, report: LintReport): void;
}

/** Which rules run, and what the document's fragments may resolve against beyond its own ids. */
export interface LintOptions {
	/** `false` turns a rule off, built-in or custom alike; every rule runs otherwise. */
	rules?: { [rule in LintRule]?: boolean } & Record<string, boolean | undefined>;
	/** Ids the page has outside the document, such as a layout's `#comments`, that a `#fragment` may name. */
	ids?: Iterable<string>;
	/**
	 * The document's own path, which a relative `other.md#id` link resolves against.
	 * @default "" (the root of `files`)
	 */
	path?: string;
	/**
	 * The ids of the other documents a link may point into, keyed by path from the same
	 * root as `path` (build each list with `anchorIds`). A link into a path listed here is
	 * checked against its ids; links to any other path are left alone.
	 */
	files?: ReadonlyMap<string, readonly string[]>;
	/** Extra rules keyed by the name their problems carry. */
	custom?: Record<string, LintCustomRule>;
}

/**
 * Lints a document and returns every problem ordered by where it starts in the source.
 * Problems are data: an empty array means the document passed. `{/* lint-disable a b *\/}`,
 * `{/* lint-enable a *\/}` and `{/* lint-disable-next-line a *\/}` comments silence rules.
 *
 * @param document - A parsed document; its positions are what the problems carry
 * @param options - Rules to turn off, ids known from outside, and custom rules
 * @returns The problems, sorted by start offset
 * @example lint(document, { rules: { "single-h1": false } })
 */
export function lint(document: Markdown.Document, options: LintOptions = {}): LintProblem[] {
	let enabled = (rule: string) => options.rules?.[rule] !== false;
	let problems: LintProblem[] = [];
	let ids = collectIds(document);
	for (let id of options.ids ?? []) ids.known.add(id);
	let path = normalizePath(options.path ?? "");
	let files = new Map<string, ReadonlySet<string>>();
	for (let [file, fileIds] of options.files ?? []) files.set(normalizePath(file), new Set(fileIds));
	let directives: Directive[] = [];

	let previousLevel: number | undefined;
	let seenH1 = false;
	let custom = Object.entries(options.custom ?? {}).filter(([rule]) => enabled(rule));

	/** Records a built-in rule's problem when that rule is on. */
	function report(rule: LintRule, message: string, position: Markdown.Position) {
		if (enabled(rule)) problems.push({ rule, message, position });
	}

	/**
	 * Reports a `#fragment` href that resolves to no id, in this document or, for a relative
	 * `file#fragment`, in the listed document it resolves to; other hrefs are left alone.
	 */
	function checkAnchor(href: string, position: Markdown.Position) {
		if (href.startsWith("#")) {
			if (href.length === 1) return;
			let fragment = decodeFragment(href.slice(1));
			if (ids.known.has(fragment)) return;
			report(
				"broken-anchor",
				`Link points at #${fragment}, which no heading or block in the document has`,
				position,
			);
			return;
		}

		let target = crossFileTarget(href, path);
		if (target === undefined) return;
		let known = target.file === path ? ids.known : files.get(target.file);
		if (known === undefined || known.has(target.fragment)) return;
		report(
			"broken-anchor",
			`Link points at ${target.file}#${target.fragment}, which no heading or block in that document has`,
			position,
		);
	}

	/** Runs every rule on one node, then on its children, so problems follow reading order. */
	function visit(node: Markdown.Node) {
		switch (node.type) {
			case "code":
				if (!node.language) report("code-language", "Code block has no language", node.position);
				break;

			case "heading":
				if (previousLevel !== undefined && node.level > previousLevel + 1) {
					report(
						"heading-increment",
						`Heading level ${node.level} follows level ${previousLevel}; expected level ${previousLevel + 1} or less`,
						node.position,
					);
				}
				previousLevel = node.level;
				if (node.level === 1) {
					if (seenH1)
						report("single-h1", "Document has more than one level-1 heading", node.position);
					seenH1 = true;
				}
				break;

			case "image":
				if (isBlank(node)) report("image-alt", "Image has no alternative text", node.position);
				break;

			case "link":
				if (node.href === "") report("empty-link", "Link has no target", node.position);
				else if (isBlank(node)) report("empty-link", "Link has no text", node.position);
				checkAnchor(node.href, node.position);
				break;

			case "element":
				checkElement(node);
				break;

			case "comment": {
				let directive = parseDirective(node);
				if (directive !== undefined) directives.push(directive);
				break;
			}
		}

		let children: Markdown.Node[] = "children" in node ? node.children : [];
		if (children.some((child) => child.type === "text")) {
			for (let found of undefinedReferences(children)) {
				report(
					"undefined-reference",
					`Reference [${found.label}] has no definition, so it renders as written`,
					found.position,
				);
			}
		}

		for (let [rule, run] of custom) {
			run(node, (message, position = node.position) => {
				problems.push({ rule, message, position });
			});
		}

		for (let child of children) visit(child);
	}

	/**
	 * Applies the image and link rules to the `img` and `a` elements an allowlist admits.
	 * An attribute still holding a variable is skipped, since its value is unknown until filled.
	 */
	function checkElement(node: Markdown.Element) {
		if (node.name === "img") {
			let alt = node.attributes.alt;
			if (alt === undefined || (typeof alt === "string" && alt.trim() === "")) {
				report("image-alt", "Image has no alternative text", node.position);
			}
		}

		if (node.name === "a") {
			let href = node.attributes.href;
			if (href === "") report("empty-link", "Link has no target", node.position);
			else if (isBlank(node)) report("empty-link", "Link has no text", node.position);
			if (typeof href === "string") checkAnchor(href, node.position);
		}
	}

	visit(document);

	for (let duplicate of ids.duplicates) {
		report(
			"duplicate-id",
			`Id #${duplicate.id} is already used by an earlier block`,
			duplicate.position,
		);
	}

	return problems
		.filter((problem) => !silenced(problem, directives))
		.sort((a, b) => a.position.start.offset - b.position.start.offset);
}

/**
 * Every id a `#fragment` into this document resolves to, the way `lint` resolves its own:
 * explicit ids plus a GitHub slug for each heading without one. Collect these per file
 * to fill the `files` option.
 *
 * @param document - A parsed or walked document
 * @returns Its ids, in document order with slugs after explicit ids
 * @example files.set("guide.md", anchorIds(document))
 */
export function anchorIds(document: Markdown.Document): string[] {
	return [...collectIds(document).known];
}

/** A `lint-*` comment, read into what it does from where it ends. */
interface Directive {
	kind: "disable" | "enable" | "disable-next-line";
	/** The rules it names; empty means every rule. */
	rules: string[];
	position: Markdown.Position;
}

/** `lint-disable`, `lint-enable` or `lint-disable-next-line`, rule names after it, and an optional `-- reason`. */
const DIRECTIVE = /^lint-(disable-next-line|disable|enable)(?:\s+([\s\S]*))?$/;

/** Reads a comment as a directive, or `undefined` for a comment that is a note for the reader. */
function parseDirective(comment: Markdown.Comment): Directive | undefined {
	let match = DIRECTIVE.exec(comment.value.trim());
	if (match === null) return undefined;
	let names = (match[2] ?? "").split(" -- ")[0] ?? "";
	return {
		kind: match[1] as Directive["kind"],
		rules: names.split(/[\s,]+/).filter((name) => name !== ""),
		position: comment.position,
	};
}

/**
 * Whether the directives before a problem turn its rule off. `lint-disable` and `lint-enable`
 * apply from where the comment ends, later ones overriding earlier ones rule by rule;
 * `lint-disable-next-line` covers problems starting on the line after the comment.
 */
function silenced(problem: LintProblem, directives: readonly Directive[]): boolean {
	let start = problem.position.start;
	let all = false;
	let disabled = new Set<string>();
	let reenabled = new Set<string>();

	for (let directive of directives) {
		let end = directive.position.end;
		if (directive.kind === "disable-next-line") {
			let named = directive.rules.length === 0 || directive.rules.includes(problem.rule);
			if (named && start.line === end.line + 1) return true;
			continue;
		}
		if (end.offset > start.offset) continue;

		if (directive.rules.length === 0) {
			all = directive.kind === "disable";
			disabled.clear();
			reenabled.clear();
			continue;
		}

		for (let rule of directive.rules) {
			if (directive.kind === "disable") {
				disabled.add(rule);
				reenabled.delete(rule);
			} else {
				disabled.delete(rule);
				reenabled.add(rule);
			}
		}
	}

	if (disabled.has(problem.rule)) return true;
	return all && !reenabled.has(problem.rule);
}

/** Every id a fragment may resolve to, and each later block that reused an explicit one. */
interface CollectedIds {
	known: Set<string>;
	duplicates: Array<{ id: string; position: Markdown.Position }>;
}

/**
 * Collects the document's ids the way a renderer assigns them: explicit `id` attributes
 * first, reserved so no slug takes them, then a GitHub slug for each heading without one,
 * from one slugger in document order so repeated headings number as they do on GitHub.
 */
function collectIds(document: Markdown.Document): CollectedIds {
	let known = new Set<string>();
	let duplicates: CollectedIds["duplicates"] = [];
	let unnamed: Markdown.Heading[] = [];

	/** Gathers explicit ids and the headings left for the slugger, in document order. */
	function gather(node: Markdown.Node) {
		let id = "attributes" in node ? node.attributes?.id : undefined;
		if (typeof id === "string" && id !== "") {
			if (known.has(id)) duplicates.push({ id, position: node.position });
			known.add(id);
		} else if (node.type === "heading") {
			unnamed.push(node);
		}

		if ("children" in node) {
			for (let child of node.children as Markdown.Node[]) gather(child);
		}
	}

	gather(document);

	let slugger = new Slugger();
	for (let id of known) slugger.reserve(id);
	for (let heading of unnamed) known.add(slugger.next(toPlainText(heading)));

	return { known, duplicates };
}

/**
 * True when a node's children read as empty or whitespace. An image inside a link
 * counts as its text, so a linked badge with alternative text passes.
 */
function isBlank(node: Markdown.Image | Markdown.Link | Markdown.Element): boolean {
	let children: Markdown.Node[] = node.children;
	return children.every((child) => toPlainText(child, { images: true }).trim() === "");
}

/** A link into another document: the path it resolves to and the fragment it names. */
interface CrossFileTarget {
	file: string;
	fragment: string;
}

/** A URL scheme, or the `//` of a protocol-relative URL, both of which leave the site's files. */
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

/**
 * Resolves `other.md#id` against the linking document's path: a relative path from its
 * folder, a `/path` from the root `files` is keyed from. A URL, or a path with no
 * fragment, yields `undefined`.
 */
function crossFileTarget(href: string, from: string): CrossFileTarget | undefined {
	if (EXTERNAL.test(href)) return undefined;
	let hash = href.indexOf("#");
	if (hash <= 0 || hash === href.length - 1) return undefined;

	let target = decodeFragment(href.slice(0, hash).split("?")[0] ?? "");
	if (target === "") return undefined;
	let folder = from.includes("/") ? from.slice(0, from.lastIndexOf("/")) : "";
	let file = target.startsWith("/") ? normalizePath(target) : normalizePath(`${folder}/${target}`);
	return { file, fragment: decodeFragment(href.slice(hash + 1)) };
}

/**
 * A path with `.` and empty segments dropped and each `..` taking the segment before it,
 * never climbing above the root, so `docs/../a.md`, `./a.md` and `/a.md` all read `a.md`.
 */
function normalizePath(path: string): string {
	let segments: string[] = [];
	for (let segment of path.split("/")) {
		if (segment === "" || segment === ".") continue;
		if (segment === "..") segments.pop();
		else segments.push(segment);
	}
	return segments.join("/");
}

/** `[text][label]`, `[label][]` and their image forms, with neither bracket pair nested. */
const REFERENCE = /!?\[([^[\]]*)\]\[([^[\]]*)\]/g;

/** A letter, digit or underscore, which before a `[` marks code-like prose such as `grid[x][y]`. */
const WORD = /[\p{L}\p{N}_]/u;

/** Stands for any inline node other than text and breaks, which no label may contain. */
const OPAQUE = "\u0000";

/** One stretch of a run of inline siblings, read as the text the reference scan sees. */
interface Segment {
	node: Markdown.Node;
	/** Where `text` starts in the joined run. */
	start: number;
	text: string;
	/** True when every character maps to one source character, so a match has exact columns. */
	exact: boolean;
}

/** A reference the parser left as text, with the label it looked for. */
interface UndefinedReference {
	label: string;
	position: Markdown.Position;
}

/**
 * Finds the full and collapsed reference forms left as literal text in a run of siblings.
 * The parser turns every reference with a definition into a link, so any left here has
 * none. The shortcut `[label]` stays out, since bracketed prose such as `[sic]` reads the same.
 */
function undefinedReferences(children: readonly Markdown.Node[]): UndefinedReference[] {
	let segments: Segment[] = [];
	let joined = "";

	for (let node of children) {
		let text = OPAQUE;
		let exact = false;
		if (node.type === "text") {
			text = node.value;
			exact = node.value.length === node.position.end.offset - node.position.start.offset;
		} else if (node.type === "softBreak" || node.type === "hardBreak") {
			text = "\n";
		}
		segments.push({ node, start: joined.length, text, exact });
		joined += text;
	}

	let found: UndefinedReference[] = [];
	for (let match of joined.matchAll(REFERENCE)) {
		let [whole, text = "", second = ""] = match;
		let label = (second === "" ? text : second).replaceAll(/\s+/g, " ").trim();
		if (label === "" || label.includes(OPAQUE) || label.startsWith("^")) continue;
		if (WORD.test(joined.charAt(match.index - 1))) continue;

		found.push({
			label,
			position: {
				start: pointAt(segments, match.index, false),
				end: pointAt(segments, match.index + whole.length - 1, true),
			},
		});
	}
	return found;
}

/**
 * The source point of a character in the joined run, or of the point just past it. A
 * character from a segment that does not map one to one takes its node's own start or end.
 */
function pointAt(segments: readonly Segment[], index: number, after: boolean): Markdown.Point {
	let segment = segments[0];
	for (let candidate of segments) if (candidate.start <= index) segment = candidate;
	if (segment === undefined) return { line: 1, column: 1, offset: index };

	let position = segment.node.position;
	if (!segment.exact) return after ? position.end : position.start;

	let shift = index - segment.start + (after ? 1 : 0);
	return {
		line: position.start.line,
		column: position.start.column + shift,
		offset: position.start.offset + shift,
	};
}

/** Percent-decodes a fragment, keeping it as written when the encoding is malformed. */
function decodeFragment(fragment: string): string {
	try {
		return decodeURIComponent(fragment);
	} catch {
		return fragment;
	}
}
