/**
 * Checks the content linter: each built-in rule on a document that breaks it and one
 * that keeps it, turning rules off by option or by comment, custom rules, links into
 * other documents, and problems ordered by where they sit in the source.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { Markdown } from "../index.js";

import { anchorIds, lint } from "./lint.js";

/** An allowlist with the two elements the rules read: links and images. */
const OPTIONS = {
	html: { a: ["href"], img: ["src", "alt"] },
} satisfies Markdown.Options;

/**
 * @param source - The markdown to read
 * @returns The parsed document, failing the test when the parser rejected it
 */
function parse(source: string): Markdown.Document {
	return unwrap(Markdown.parse(source, OPTIONS)).document;
}

/**
 * @param source - The markdown to lint
 * @param options - The rule toggles and extras to lint with
 * @returns The rule names of every problem, in order
 */
function rules(source: string, options?: Parameters<typeof lint>[1]): string[] {
	return lint(parse(source), options).map((problem) => problem.rule);
}

describe("lint", () => {
	test("returns no problems for a clean document", () => {
		let source = [
			"# Title",
			"",
			"## Install {% #setup %}",
			"",
			"See [setup](#setup) and [usage](#usage).",
			"",
			"### Usage",
			"",
			"```ts",
			"let a = 1;",
			"```",
			"",
			"![A cat](cat.png)",
		].join("\n");

		expect(lint(parse(source))).toEqual([]);
	});

	describe("code-language", () => {
		test("reports a code block with no language at its position", () => {
			let problems = lint(parse("Text\n\n```\nlet a = 1;\n```"));

			expect(problems).toEqual([
				{
					rule: "code-language",
					message: "Code block has no language",
					position: expect.objectContaining({ start: expect.objectContaining({ line: 3 }) }),
				},
			]);
		});

		test("reports indented code, which carries no language", () => {
			expect(rules("Text\n\n    let a = 1;")).toEqual(["code-language"]);
		});

		test("accepts a fenced block with a language", () => {
			expect(rules("```js\nlet a = 1;\n```")).toEqual([]);
		});
	});

	describe("heading-increment", () => {
		test("reports a heading that skips a level", () => {
			let problems = lint(parse("## One\n\n#### Two"));

			expect(problems).toMatchObject([
				{
					rule: "heading-increment",
					message: "Heading level 4 follows level 2; expected level 3 or less",
					position: { start: { line: 3, column: 1 } },
				},
			]);
		});

		test("lets the first heading be any level, and a later one go back up", () => {
			expect(rules("### One\n\n#### Two\n\n# Three\n\n## Four")).toEqual([]);
		});

		test("reads headings nested in other blocks in document order", () => {
			expect(rules("# One\n\n> ### Two")).toEqual(["heading-increment"]);
		});
	});

	describe("single-h1", () => {
		test("reports every level-1 heading after the first", () => {
			let problems = lint(parse("# One\n\n# Two\n\n# Three"));

			expect(problems).toMatchObject([
				{ rule: "single-h1", position: { start: { line: 3 } } },
				{ rule: "single-h1", position: { start: { line: 5 } } },
			]);
		});

		test("accepts one level-1 heading", () => {
			expect(rules("# One\n\n## Two")).toEqual([]);
		});
	});

	describe("image-alt", () => {
		test("reports an image with no alternative text", () => {
			let problems = lint(parse("Look ![](cat.png)"));

			expect(problems).toMatchObject([
				{ rule: "image-alt", position: { start: { line: 1, column: 6 } } },
			]);
		});

		test("reports an image whose alternative text is only whitespace", () => {
			expect(rules("![  ](cat.png)")).toEqual(["image-alt"]);
		});

		test("reports an img element without a non-empty alt", () => {
			expect(rules('<img src="a.png">\n\n<img src="b.png" alt="">')).toEqual([
				"image-alt",
				"image-alt",
			]);
		});

		test("accepts images that describe themselves", () => {
			expect(rules('![A cat](cat.png) <img src="a.png" alt="A dog">')).toEqual([]);
		});
	});

	describe("empty-link", () => {
		test("reports a link with an empty href", () => {
			expect(rules("[Docs]()")).toEqual(["empty-link"]);
		});

		test("reports a link with no text", () => {
			let problems = lint(parse("Go [](https://example.com) now"));

			expect(problems).toMatchObject([
				{ rule: "empty-link", position: { start: { line: 1, column: 4 } } },
			]);
		});

		test("reports an a element with no text", () => {
			expect(rules('<a href="https://example.com"></a>')).toEqual(["empty-link"]);
		});

		test("accepts a link with text and a target", () => {
			expect(rules("[Docs](https://example.com)")).toEqual([]);
		});
	});

	describe("broken-anchor", () => {
		test("reports a fragment that matches no id", () => {
			let problems = lint(parse("# Title\n\nSee [usage](#usage)."));

			expect(problems).toMatchObject([
				{
					rule: "broken-anchor",
					message: "Link points at #usage, which no heading or block in the document has",
					position: { start: { line: 3, column: 5 } },
				},
			]);
		});

		test("resolves a fragment against a heading's GitHub slug", () => {
			expect(rules("## Hello, World!\n\n[Jump](#hello-world)")).toEqual([]);
		});

		test("numbers repeated headings the way GitHub does", () => {
			expect(rules("## Props\n\n## Props\n\n[a](#props) [b](#props-1)")).toEqual([]);
			expect(rules("## Props\n\n[a](#props-1)")).toEqual(["broken-anchor"]);
		});

		test("resolves an explicit id, and reserves it ahead of the slugs", () => {
			let source = "## Setup\n\n## Install {% #setup %}\n\n[a](#setup) [b](#setup-1)";
			expect(rules(source)).toEqual([]);
		});

		test("drops the slug of a heading that carries an explicit id", () => {
			expect(rules("## Install {% #setup %}\n\n[a](#install)")).toEqual(["broken-anchor"]);
		});

		test("resolves an id annotated on any block", () => {
			expect(rules("{% #intro %}\nSome text.\n\n[a](#intro)")).toEqual([]);
		});

		test("checks the href of an a element", () => {
			expect(rules('<a href="#missing">Jump</a>')).toEqual(["broken-anchor"]);
		});

		test("decodes a percent-encoded fragment", () => {
			expect(rules("## Café\n\n[a](#caf%C3%A9)")).toEqual([]);
		});

		test("accepts ids the caller knows from outside the document", () => {
			expect(rules("[a](#comments)", { ids: ["comments"] })).toEqual([]);
		});

		test("leaves links to other pages and a bare # alone", () => {
			expect(rules("[a](/docs#missing) [b](#)")).toEqual([]);
		});

		describe("into other documents", () => {
			let files = new Map([
				["docs/guide.md", ["install", "usage"]],
				["README.md", ["license"]],
			]);

			test("checks a relative link against the ids of the document it resolves to", () => {
				let problems = lint(parse("[a](guide.md#install) [b](guide.md#missing)"), {
					path: "docs/intro.md",
					files,
				});

				expect(problems).toMatchObject([
					{
						rule: "broken-anchor",
						message:
							"Link points at docs/guide.md#missing, which no heading or block in that document has",
						position: { start: { column: 23 } },
					},
				]);
			});

			test("resolves ../ and ./ segments, and a path from the root", () => {
				let options = { path: "docs/api/intro.md", files };
				expect(rules("[a](../../README.md#license) [b](.././guide.md#usage)", options)).toEqual([]);
				expect(rules("[a](/docs/guide.md#usage) [b](../guide.md#nope)", options)).toEqual([
					"broken-anchor",
				]);
			});

			test("decodes the path and the fragment, and ignores a query", () => {
				let encoded = new Map([["docs/my guide.md", ["café"]]]);
				let source = "[a](my%20guide.md?v=1#caf%C3%A9)";
				expect(rules(source, { path: "docs/a.md", files: encoded })).toEqual([]);
			});

			test("checks a link to the document's own path against its own ids", () => {
				let source = "## Intro\n\n[a](intro.md#intro) [b](./intro.md#nope)";
				expect(rules(source, { path: "docs/intro.md", files })).toEqual(["broken-anchor"]);
			});

			test("leaves unlisted paths, URLs and links without a fragment alone", () => {
				let source =
					"[a](other.md#x) [b](https://example.com/guide.md#x) [c](//cdn.com/guide.md#x) [d](guide.md)";
				expect(rules(source, { path: "docs/intro.md", files })).toEqual([]);
			});

			test("reads ids from anchorIds the way lint resolves its own", () => {
				let guide = parse("## Usage\n\n## Usage\n\n## Setup {% #install %}");
				let options = { path: "intro.md", files: new Map([["guide.md", anchorIds(guide)]]) };

				expect(anchorIds(guide)).toEqual(["install", "usage", "usage-1"]);
				expect(rules("[a](guide.md#usage-1) [b](guide.md#setup)", options)).toEqual([
					"broken-anchor",
				]);
			});
		});
	});

	describe("duplicate-id", () => {
		test("reports every block after the first that claims an id", () => {
			let source = "## One {% #same %}\n\n## Two {% #same %}";
			let problems = lint(parse(source));

			expect(problems).toMatchObject([
				{
					rule: "duplicate-id",
					message: "Id #same is already used by an earlier block",
					position: { start: { line: 3 } },
				},
			]);
		});

		test("accepts distinct ids", () => {
			expect(rules("## One {% #a %}\n\n## Two {% #b %}")).toEqual([]);
		});
	});

	describe("undefined-reference", () => {
		test("reports full and collapsed references with no definition at their position", () => {
			let problems = lint(parse("See [text][missing] and ![cat][].\n\n[ok][x]\n\n[x]: /x"));

			expect(problems).toMatchObject([
				{
					rule: "undefined-reference",
					message: "Reference [missing] has no definition, so it renders as written",
					position: {
						start: { line: 1, column: 5, offset: 4 },
						end: { line: 1, column: 20, offset: 19 },
					},
				},
				{
					rule: "undefined-reference",
					message: "Reference [cat] has no definition, so it renders as written",
					position: { start: { column: 25 }, end: { column: 33 } },
				},
			]);
		});

		test("reports a reference whose text holds markup or spans a line", () => {
			let problems = lint(parse("A [*b*][nope] c\n\nA [foo\nbar][] c"));

			expect(problems).toMatchObject([
				{ message: "Reference [nope] has no definition, so it renders as written" },
				{
					message: "Reference [foo bar] has no definition, so it renders as written",
					position: { start: { line: 3, column: 3 }, end: { line: 4, column: 7 } },
				},
			]);
		});

		test("reports references in headings, emphasis and table cells", () => {
			let source = "## A [b][c]\n\n*[d][]*\n\n| x |\n| - |\n| [e][f] |";
			expect(rules(source)).toEqual([
				"undefined-reference",
				"undefined-reference",
				"undefined-reference",
			]);
		});

		test("leaves bracketed prose, code and indexing alone", () => {
			let source = [
				"He said [sic] it [twice].",
				"",
				"Read `[a][b]` and grid[x][y], and [ ][ ] and [^note][x].",
				"",
				"    [a][b]",
			].join("\n");
			expect(rules(source, { rules: { "code-language": false } })).toEqual([]);
		});

		test("leaves a reference with a definition, which parses as a link", () => {
			expect(rules("[Docs][docs] and [docs][]\n\n[docs]: https://example.com")).toEqual([]);
		});
	});

	describe("options.rules", () => {
		test("turns a rule off", () => {
			let source = "# One\n\n# Two\n\n```\nx\n```";
			expect(rules(source, { rules: { "single-h1": false } })).toEqual(["code-language"]);
			expect(rules(source, { rules: { "code-language": false, "single-h1": false } })).toEqual([]);
		});

		test("turns a custom rule off by its name", () => {
			let custom = {
				"no-todo": (node: Markdown.Node, report: (message: string) => void) => {
					if (node.type === "text" && node.value.includes("TODO")) report("TODO left in");
				},
			};
			expect(rules("TODO", { custom, rules: { "no-todo": false } })).toEqual([]);
		});
	});

	describe("disable comments", () => {
		test("lint-disable turns named rules off until lint-enable turns them back on", () => {
			let source = [
				"{/* lint-disable code-language image-alt */}",
				"",
				"```",
				"x",
				"```",
				"",
				"![](a.png)",
				"",
				"{/* lint-enable code-language */}",
				"",
				"```",
				"y",
				"```",
				"",
				"![](b.png)",
			].join("\n");

			expect(
				lint(parse(source)).map((problem) => [problem.rule, problem.position.start.line]),
			).toEqual([["code-language", 11]]);
		});

		test("lint-disable with no names turns every rule off, custom ones included", () => {
			let custom = {
				"no-todo": (node: Markdown.Node, report: (message: string) => void) => {
					if (node.type === "text" && node.value.includes("TODO")) report("TODO left in");
				},
			};
			let source = "TODO\n\n{/* lint-disable */}\n\n# A\n\n# B TODO\n\n![](a.png)";

			expect(rules(source, { custom })).toEqual(["no-todo"]);
		});

		test("lint-enable with names re-enables those rules inside a blanket disable", () => {
			let source = [
				"{/* lint-disable */}",
				"{/* lint-enable image-alt */}",
				"",
				"# A",
				"",
				"# B",
				"",
				"![](a.png)",
				"",
				"{/* lint-enable */}",
				"",
				"# C",
			].join("\n");

			expect(rules(source)).toEqual(["image-alt", "single-h1"]);
		});

		test("nested disables lift one rule at a time", () => {
			let source = [
				"{/* lint-disable single-h1 */}",
				"{/* lint-disable image-alt */}",
				"",
				"# A",
				"",
				"# B ![](a.png)",
				"",
				"{/* lint-enable image-alt */}",
				"",
				"# C ![](b.png)",
				"",
				"{/* lint-enable single-h1 */}",
				"",
				"# D",
			].join("\n");

			expect(
				lint(parse(source)).map((problem) => [problem.rule, problem.position.start.line]),
			).toEqual([
				["image-alt", 10],
				["single-h1", 14],
			]);
		});

		test("lint-disable-next-line covers only the line after it, for the rules it names", () => {
			let source = [
				"# A",
				"",
				"{/* lint-disable-next-line single-h1, image-alt -- the title repeats here */}",
				"# B ![](a.png)",
				"",
				"{/* lint-disable-next-line code-language */}",
				"# C",
			].join("\n");

			expect(
				lint(parse(source)).map((problem) => [problem.rule, problem.position.start.line]),
			).toEqual([["single-h1", 7]]);
		});

		test("reads an inline comment as a directive from where it ends", () => {
			let source =
				"![](a.png) {/* lint-disable image-alt */} ![](b.png)\n{/* lint-disable-next-line */}\n![](c.png)";

			expect(lint(parse(source)).map((problem) => problem.position.start.column)).toEqual([1]);
		});

		test("treats any other comment as a note", () => {
			expect(rules("{/* lint is on here */}\n\n![](a.png)")).toEqual(["image-alt"]);
		});
	});

	describe("options.custom", () => {
		test("reports at the node by default, or at a given position", () => {
			let problems = lint(parse("Intro\n\nA TODO here"), {
				custom: {
					"no-todo"(node, report) {
						if (node.type === "text" && node.value.includes("TODO")) report("TODO left in");
					},
					"no-document"(node, report) {
						if (node.type === "document") {
							report("Whole document", {
								start: { line: 1, column: 1, offset: 0 },
								end: { line: 1, column: 2, offset: 1 },
							});
						}
					},
				},
			});

			expect(problems).toMatchObject([
				{ rule: "no-document", message: "Whole document", position: { start: { offset: 0 } } },
				{ rule: "no-todo", message: "TODO left in", position: { start: { line: 3 } } },
			]);
		});
	});

	test("orders problems by their position in the source", () => {
		let source = ["# One", "", "```", "x", "```", "", "# Two", "", "![](a.png)"].join("\n");
		let problems = lint(parse(source));

		expect(problems.map((problem) => [problem.rule, problem.position.start.line])).toEqual([
			["code-language", 3],
			["single-h1", 7],
			["image-alt", 9],
		]);
	});
});
