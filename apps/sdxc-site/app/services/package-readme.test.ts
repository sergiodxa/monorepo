/**
 * Tests for the example a package's hero shows beside its pitch: a source block first, a
 * multi-line shell block for a command-line package, and nothing too long to fit whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { firstExample } from "~/app/services/package-readme";

/** Parses a README body, failing the test on a parse error. */
function parse(source: string): Markdown.Document {
	let parsed = Markdown.parse(source);
	if (isFailure(parsed)) throw parsed.error;
	return parsed.data.document;
}

describe("firstExample", () => {
	test("takes the first source block past the install line", () => {
		let document = parse(
			["```sh", "npm add @sdxc/x", "```", "", "```ts", 'import { x } from "@sdxc/x";', "```"].join(
				"\n",
			),
		);
		expect(firstExample(document)?.content).toBe('import { x } from "@sdxc/x";\n');
	});

	test("prefers a source block over an earlier shell block", () => {
		let document = parse(
			["```sh", "x one", "x two", "```", "", "```tsx", "<X />", "```"].join("\n"),
		);
		expect(firstExample(document)?.language).toBe("tsx");
	});

	test("falls back to a shell block of more than one line", () => {
		let document = parse(
			[
				"```sh",
				"npm add -g @sdxc/x",
				"```",
				"",
				"```sh",
				"x create app",
				"x make model",
				"```",
			].join("\n"),
		);
		expect(firstExample(document)?.content).toBe("x create app\nx make model\n");
	});

	test("skips a block too long to fit beside the pitch", () => {
		let long = Array.from({ length: 30 }, (_, index) => `let a${index} = ${index};`);
		let document = parse(["```ts", ...long, "```", "", "```ts", "let b = 1;", "```"].join("\n"));
		expect(firstExample(document)?.content).toBe("let b = 1;\n");
	});

	test("returns null for a README with no example", () => {
		expect(firstExample(parse("Just prose."))).toBeNull();
	});
});
