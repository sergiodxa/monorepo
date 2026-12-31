/**
 * Run with Bun by `entries.test.ts`: bundles the root entry point and each function's subpath
 * for the browser and prints, as JSON, the package modules each bundle keeps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { relative, resolve } from "node:path";

/** The package directory, which every reported module path is relative to. */
const PACKAGE = resolve(import.meta.dir, "..");

/** The `src/` file behind each entry point in `package.json`'s `exports`. */
const ENTRIES = [
	"index",
	"decode",
	"decode-animation",
	"encode",
	"encode-animation",
	"probe",
	"sniff",
];

/** The bundle of one entry point, where each module keeps the `// path` comment Bun writes. */
async function bundle(entry: string): Promise<string> {
	let build = await Bun.build({
		entrypoints: [resolve(PACKAGE, "src", `${entry}.ts`)],
		target: "browser",
	});
	let [output] = build.outputs;
	if (!build.success || !output) throw new AggregateError(build.logs, `${entry} failed to bundle`);
	return output.text();
}

/**
 * The package's own modules in an unminified bundle that keep any code, as paths relative to
 * the package.
 */
function modules(source: string): string[] {
	let paths = new Set<string>();
	let sections = [...source.matchAll(/^\/\/ (.+\.ts)$/gm)];
	for (let [index, section] of sections.entries()) {
		let [, path = ""] = section;
		let end = sections[index + 1]?.index ?? source.length;
		let code = source.slice((section.index ?? 0) + section[0].length, end);
		if (code.trim() === "") continue;
		let local = relative(PACKAGE, resolve(process.cwd(), path));
		if (!local.startsWith("..")) paths.add(local);
	}
	return [...paths].sort();
}

let report: Record<string, string[]> = {};
for (let entry of ENTRIES) report[entry] = modules(await bundle(entry));

process.stdout.write(JSON.stringify(report));
