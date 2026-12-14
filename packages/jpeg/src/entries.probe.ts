/**
 * Run with Bun by `entries.test.ts`: bundles the root entry point and each function's subpath
 * for the browser and prints, as JSON, the package modules each bundle keeps, the codec
 * functions it defines, its minified size and, split into chunks, the modules of each chunk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { relative, resolve } from "node:path";

/** The package directory, which every reported module path is relative to. */
const PACKAGE = resolve(import.meta.dir, "..");

/** The `src/` file behind each entry point in `package.json`'s `exports`. */
const ENTRIES = ["index", "decode", "encode", "probe", "sniff"];

/**
 * The bundle of one entry point, unminified when `minify` is off so each module keeps the
 * `// path` comment Bun writes above it.
 */
async function bundle(entry: string, minify: boolean): Promise<string> {
	let build = await Bun.build({
		entrypoints: [resolve(PACKAGE, "src", `${entry}.ts`)],
		target: "browser",
		minify,
	});
	let [output] = build.outputs;
	if (!build.success || !output) throw new AggregateError(build.logs, `${entry} failed to bundle`);
	return output.text();
}

/** The package's own modules in an unminified bundle, as paths relative to the package. */
function modules(source: string): string[] {
	let paths = new Set<string>();
	for (let [, path = ""] of source.matchAll(/^\/\/ (.+\.ts)$/gm)) {
		let local = relative(PACKAGE, resolve(process.cwd(), path));
		if (!local.startsWith("..")) paths.add(local);
	}
	return [...paths].sort();
}

/** Which of the codec's four functions the bundle defines, under any renamed binding. */
function functions(source: string): string[] {
	return ["decode", "encode", "probe", "sniff"].filter((name) =>
		new RegExp(`\\bfunction ${name}\\d*\\(`).test(source),
	);
}

/**
 * The package modules of each output when `entry` is bundled with code splitting, the way a
 * thread finds a handler file of its own.
 */
async function chunks(entry: string): Promise<string[][]> {
	let build = await Bun.build({
		entrypoints: [resolve(PACKAGE, "src", `${entry}.ts`)],
		target: "browser",
		splitting: true,
	});
	if (!build.success) throw new AggregateError(build.logs, `${entry} failed to split`);
	return await Promise.all(build.outputs.map(async (output) => modules(await output.text())));
}

let report: Record<
	string,
	{ modules: string[]; functions: string[]; bytes: number; chunks: string[][] }
> = {};
for (let entry of ENTRIES) {
	let source = await bundle(entry, false);
	let minified = await bundle(entry, true);
	report[entry] = {
		modules: modules(source),
		functions: functions(source),
		bytes: new TextEncoder().encode(minified).byteLength,
		chunks: await chunks(entry),
	};
}

process.stdout.write(JSON.stringify(report));
