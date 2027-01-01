/**
 * Which workspaces' stories a change can redraw, over a small repository on disk. The imports are
 * followed with Bun's parser and resolver, which Vitest's workers lack, so each question runs in a
 * Bun process that answers as JSON.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterAll, beforeAll, describe, expect, test } from "vitest";

/** Two apps over one package of components: `blog` draws its button, `books` draws its card. */
const FILES: Record<string, string> = {
	"apps/blog/package.json": `{ "name": "blog" }`,
	"apps/blog/tsconfig.json": `{ "compilerOptions": { "paths": { "~/*": ["./*"] } } }`,
	"apps/blog/resources/home.stories.tsx": `import { Home } from "~/resources/home"; export default { Home };`,
	"apps/blog/resources/home.tsx": `import { Button } from "@sdxc/ui/button"; export let Home = Button;`,
	"apps/blog/app/jobs/send.ts": `export let send = 1;`,
	"apps/blog/public/logo.svg": `<svg/>`,
	"apps/blog/README.md": `# Blog`,
	"apps/books/package.json": `{ "name": "books" }`,
	"apps/books/.config/stories.tsx": `import "../app.css";`,
	"apps/books/app.css": `@import "@sdxc/ui/theme.css";`,
	"apps/books/page.stories.tsx": `import { Card } from "@sdxc/ui/card"; import type { Button } from "@sdxc/ui/button"; export default { Card };`,
	"apps/shop/package.json": `{ "name": "shop" }`,
	"apps/shop/page.stories.tsx": `let data = import.meta.glob("./generated/*.json"); export default { data };`,
	"packages/ui/package.json": JSON.stringify({
		name: "@sdxc/ui",
		exports: { "./theme.css": "./theme.css", "./*": "./src/*.tsx" },
		imports: { "#platform/id": { browser: "./src/id.browser.ts", default: "./src/id.ts" } },
	}),
	"packages/ui/theme.css": `:root {}`,
	"packages/ui/src/button.tsx": `import { id } from "#platform/id"; export let Button = id;`,
	"packages/ui/src/button.test.tsx": `import "./button.js";`,
	"packages/ui/src/card.tsx": `export let Card = 1;`,
	"packages/ui/src/id.ts": `export let id = 1;`,
	"packages/ui/src/id.browser.ts": `export let id = 2;`,
};

/** Runs inside Bun: reads the root and the changed files, and prints the workspaces kept. */
const PROBE = `
	let { storiesReachedBy } = await import(process.env.SUBJECT);
	let owned = JSON.parse(process.env.OWNED);
	let workspaces = ["apps/blog", "apps/books", "apps/shop"].map((path) => ({
		path,
		files: async () => owned.filter((file) => file.startsWith(path + "/")),
	}));
	let kept = await storiesReachedBy(process.env.ROOT, JSON.parse(process.env.CHANGED), workspaces);
	console.log(JSON.stringify([...kept.keys()]));
`;

let root = "";

/** The workspaces whose stories a change to `changed` can redraw. */
function reached(...changed: string[]): string[] {
	let output = execFileSync("bun", ["-e", PROBE], {
		encoding: "utf8",
		env: {
			...process.env,
			SUBJECT: join(import.meta.dirname, "ci-stories.ts"),
			ROOT: root,
			OWNED: JSON.stringify(Object.keys(FILES)),
			CHANGED: JSON.stringify(changed),
		},
	});
	return JSON.parse(output) as string[];
}

beforeAll(() => {
	root = mkdtempSync(join(tmpdir(), "ci-stories-"));
	for (let [path, text] of Object.entries(FILES)) {
		mkdirSync(join(root, dirname(path)), { recursive: true });
		writeFileSync(join(root, path), text);
	}
	mkdirSync(join(root, "node_modules/@sdxc"), { recursive: true });
	symlinkSync(join(root, "packages/ui"), join(root, "node_modules/@sdxc/ui"));
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("storiesReachedBy", () => {
	test("keeps the apps that draw a component, and every one it cannot follow", () => {
		expect(reached("packages/ui/src/button.tsx")).toEqual(["apps/blog", "apps/shop"]);
		expect(reached("packages/ui/src/card.tsx")).toEqual(["apps/books", "apps/shop"]);
	});

	test("follows the file a browser picks as well as the server's", () => {
		expect(reached("packages/ui/src/id.ts")).toContain("apps/blog");
		expect(reached("packages/ui/src/id.browser.ts")).toContain("apps/blog");
	});

	test("follows the stylesheets of the stories' settings", () => {
		expect(reached("packages/ui/theme.css")).toEqual(["apps/books", "apps/shop"]);
	});

	test("counts an app's own assets, and the manifest of a package it draws from", () => {
		expect(reached("apps/blog/public/logo.svg")).toContain("apps/blog");
		expect(reached("packages/ui/package.json")).toEqual(["apps/blog", "apps/books", "apps/shop"]);
	});

	test("leaves out tests, documents and code no story loads", () => {
		let changed = [
			"packages/ui/src/button.test.tsx",
			"apps/blog/README.md",
			"apps/blog/app/jobs/send.ts",
		];
		expect(reached(...changed)).toEqual(["apps/shop"]);
	});
});
