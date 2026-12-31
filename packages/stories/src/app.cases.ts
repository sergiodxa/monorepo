/**
 * Builds a small app on disk for the tests: Remix components and nothing else, with a story of
 * every kind the tool treats differently. It sits outside the repository, so what it imports
 * resolves the way it does for an installed app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdirSync, mkdtempSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** Files that make every kind of story: an island, a part, a full page and a frame. */
export const APP_FILES: Readonly<Record<string, string>> = {
	"package.json": `{ "name": "fixture", "private": true, "type": "module" }`,
	"tsconfig.json": `{ "compilerOptions": { "jsx": "react-jsx", "jsxImportSource": "@remix-run/component", "module": "esnext", "moduleResolution": "bundler" } }`,
	"public/logo.svg": `<svg xmlns="http://www.w3.org/2000/svg"/>`,
	"app.css": `:root { --accent: tomato; --logo: url("/logo.svg") } body { background: url("/logo.svg") }`,
	".config/stories.tsx": `
		import "../app.css";
		export let config = { viewports: { narrow: 320 } };
		export default function Layout(handle) {
			return () => <main id="layout">{handle.props.children}</main>;
		}
	`,
	"views/counter.tsx": `
		import { clientEntry, on } from "@remix-run/component";
		import "./counter.css";
		import LIMITS from "./limits.json";
		import NOTES from "./notes.md?raw";
		import WORKER_URL from "./worker.js?worker&url";
		export let Counter = clientEntry(import.meta.url, function Counter(handle) {
			let count = handle.props.start;
			if (typeof document !== "undefined") document.documentElement.dataset.worker = [WORKER_URL, NOTES, LIMITS.most].join();
			return () => (
				<button mix={on("click", () => { count += 1; void handle.update(); })}>{count}</button>
			);
		});
	`,
	"views/limits.json": `{ "most": 4321 }`,
	"views/notes.md": "Counted by hand",
	"views/worker.js": `self.postMessage("working");`,
	"views/counter.css": `output { color: teal }`,
	"views/counter.stories.tsx": `
		import { Counter } from "./counter";
		export default { zero: () => <Counter start={0} />, many: () => <Counter start={99} /> };
	`,
	"views/page.stories.tsx": `
		function Page() {
			return () => (
				<html lang="en"><head><title>Whole page</title></head><body><h1>Whole</h1></body></html>
			);
		}
		function Arabic() {
			return () => <html dir="rtl" lang="ar"><head></head><body>مرحبا</body></html>;
		}
		export default { whole: () => <Page />, arabic: () => <Arabic /> };
	`,
	"views/frame.stories.tsx": `
		import { Frame } from "@remix-run/component";
		export let frames = {
			"/bill": (url) => <p>Bill for {url.searchParams.get("hours")} hours</p>,
			"/outer": () => <Frame src="/bill?hours=3" />,
		};
		export default {
			framed: () => <Frame src="/activity" />,
			answered: () => <Frame src="/bill?hours=40" />,
			nested: () => <Frame src="/outer" />,
		};
	`,
};

/** Files that fail: one while it loads, one while its view renders. */
export const BROKEN_FILES: Readonly<Record<string, string>> = {
	"views/missing.stories.tsx": `import "./gone"; export default {};`,
	"views/throws.stories.tsx": `
		function Throws() { return () => { throw new Error("No invoices given"); }; }
		console.log("logged while loading");
		export default { fine: () => <p>Fine</p>, bad: () => <Throws /> };
	`,
};

/**
 * Writes `files` into a new folder with Remix installed.
 *
 * @returns The app's absolute path.
 */
export function writeApp(files: Readonly<Record<string, string>>): string {
	let root = realpathSync(mkdtempSync(join(tmpdir(), "sdxc-stories-")));
	for (let [path, content] of Object.entries(files)) {
		mkdirSync(dirname(join(root, path)), { recursive: true });
		writeFileSync(join(root, path), content);
	}
	mkdirSync(join(root, "node_modules/@remix-run"), { recursive: true });
	symlinkSync(
		realpathSync(join(import.meta.dirname, "../node_modules/@remix-run/component")),
		join(root, "node_modules/@remix-run/component"),
	);
	return root;
}
