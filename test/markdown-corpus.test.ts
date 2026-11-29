/**
 * Runs every markdown file the applications serve through `@sdxc/markdown` and
 * checks that writing a parsed document back is idempotent, so real content keeps
 * finding the inputs the parser or serializer mishandles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { Markdown } from "@sdxc/markdown";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

/** Repo root, resolved from this file so the scan targets the same tree from any cwd. */
const ROOT = join(import.meta.dirname, "..");

/** Every markdown file the applications serve as content, sorted so a failure names a stable one first. */
const FILES = globSync("apps/*/resources/**/*.md", { cwd: ROOT })
	.filter((path) => !path.includes("/node_modules/"))
	.sort();

/** Writes a document back through the package, which only the frontmatter branch can fail. */
function roundTrip(source: string): string {
	return unwrap(Markdown.stringify(unwrap(Markdown.parse(source)).document));
}

describe("the markdown corpus round-trips", () => {
	test("the corpus is where it is expected to be", () => {
		expect(FILES.length).toBeGreaterThan(0);
	});

	test.each(FILES)("%s parses and writes back idempotently", (file) => {
		let once = roundTrip(readFileSync(join(ROOT, file), "utf8"));

		expect(roundTrip(once)).toBe(once);
	});
});
