import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Every case the blueprint benchmarks time against the generators people install for the same
 * job (plop, hygen, scaffdog) and the template engines generators are written on (Handlebars,
 * EJS): rendering stubs in memory and generating files on disk. `bun run bench --only blueprint`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, LibraryDefinition, Suite } from "@sdxc/bench";
import type { NodePlopAPI } from "node-plop";

import * as s from "@remix-run/data-schema";
import * as scaffdog from "@scaffdog/engine";
import { defineCase } from "@sdxc/bench";
import { unwrap } from "@sdxc/result";
import ejs from "ejs";
import handlebars from "handlebars";
import { Logger, runner } from "hygen";
import nodePlop from "node-plop";

import * as blueprint from "../src/index.js";

import type { Values } from "./stubs.js";

import {
	CONTROLLER,
	FILES,
	MODEL,
	toEJS,
	toHandlebars,
	toHygen,
	toPlop,
	toScaffdog,
	valuesOf,
} from "./stubs.js";

/** How many times a call renders stub text the size of one source file. */
const RENDERS = 300;

/** How many times a call renders that stub compiled beforehand. */
const COMPILED_RENDERS = 2_000;

/** How many fields the loop-heavy stub walks, three times each. */
const FIELDS = 200;

/** How many times a call renders the loop-heavy stub, as text or compiled. */
const LIST_RENDERS = 40;

/** Keeps one character of every rendered string observable, so a rope is flattened in the call. */
const SINK = { read: 0 };

/** Plop as a plopfile gets it, with its built-in helpers, once {@link loadPlop} has run. */
const PLOP: { api?: NodePlopAPI } = {};

/** Builds the plop instance, which plop only does asynchronously. */
async function loadPlop(): Promise<void> {
	PLOP.api ??= await nodePlop("", { destBasePath: tmpdir(), force: false });
}

/** The plop instance a case's `input` built. */
function plop(): NodePlopAPI {
	if (PLOP.api === undefined) throw new Error("plop was not loaded");
	return PLOP.api;
}

/** Handlebars with this package's filters as helpers, writing values unescaped as code needs. */
const HANDLEBARS = handlebars.create();
for (let [name, filter] of Object.entries(blueprint.FILTERS)) {
	HANDLEBARS.registerHelper(name, (value: string) => filter(value));
}

/** One stub and the values it renders with. */
interface Page {
	stub: string;
	values: Values;
}

/** Calls `render` `times` times, reading every string, and returns the last. */
function repeat(times: number, render: () => string): string {
	let text = "";
	for (let index = 0; index < times; index++) {
		text = render();
		SINK.read += text.charCodeAt(0);
	}
	return text;
}

/** A library's work, built from the input on the first call and reused by every later one. */
function once<Input>(prepare: (input: Input) => () => unknown): (input: Input) => unknown {
	let call: (() => unknown) | undefined;
	return (input) => (call ??= prepare(input))();
}

/** What scaffdog reads values from. */
function scaffdogContext(values: Values): ReturnType<typeof scaffdog.createContext> {
	return scaffdog.createContext({ variables: new Map(Object.entries(values)) as never });
}

/** Rendering stub text, compiled on every render, as a generator run does with each stub. */
function textCase(name: string, times: number, page: () => Page): BenchCase {
	return defineCase({
		name: `${name} ×${times.toLocaleString("en")}`,
		async input() {
			await loadPlop();
			return page();
		},
		libraries: [
			{
				name: "@sdxc/blueprint",
				run: ({ stub, values }: Page) =>
					repeat(times, () => unwrap(blueprint.render(stub, values))),
			},
			{
				name: "node-plop",
				package: "node-plop",
				run: once(({ stub, values }: Page) => {
					let text = toPlop(stub);
					let api = plop();
					return () => repeat(times, () => api.renderString(text, values));
				}),
			},
			{
				name: "@scaffdog/engine",
				package: "@scaffdog/engine",
				run: once(({ stub, values }: Page) => {
					let text = toScaffdog(stub);
					return () => repeat(times, () => scaffdog.render(text, scaffdogContext(values)));
				}),
			},
			{
				name: "handlebars",
				package: "handlebars",
				run: once(({ stub, values }: Page) => {
					let text = toHandlebars(stub);
					return () => repeat(times, () => HANDLEBARS.compile(text, { noEscape: true })(values));
				}),
			},
			{
				name: "ejs",
				package: "ejs",
				run: once(({ stub, values }: Page) => {
					let text = toEJS(stub);
					return () => repeat(times, () => ejs.render(text, { ...values, f: blueprint.FILTERS }));
				}),
			},
		],
	});
}

/** Rendering one stub compiled beforehand, as a generator writing many records does. */
function compiledCase(name: string, times: number, page: () => Page): BenchCase {
	return defineCase({
		name: `${name} ×${times.toLocaleString("en")}`,
		input: page,
		libraries: [
			{
				name: "@sdxc/blueprint",
				run: once(({ stub, values }: Page) => {
					let template = unwrap(blueprint.compile(stub, "bench"));
					return () => repeat(times, () => unwrap(blueprint.render(template, values)));
				}),
			},
			{
				name: "@scaffdog/engine",
				package: "@scaffdog/engine",
				run: once(({ stub, values }: Page) => {
					let program = scaffdog.parse(toScaffdog(stub));
					return () => repeat(times, () => scaffdog.compile(program, scaffdogContext(values)));
				}),
			},
			{
				name: "handlebars",
				package: "handlebars",
				run: once(({ stub, values }: Page) => {
					let render = HANDLEBARS.compile(toHandlebars(stub), { noEscape: true });
					return () => repeat(times, () => render(values));
				}),
			},
			{
				name: "ejs",
				package: "ejs",
				run: once(({ stub, values }: Page) => {
					let render = ejs.compile(toEJS(stub));
					let scope = { ...values, f: blueprint.FILTERS };
					return () => repeat(times, () => render(scope) as string);
				}),
			},
		],
	});
}

/** A generator's stubs on disk in each library's syntax, and a folder for what they write. */
interface Workspace {
	root: string;
	values: Values;
}

/** The files one generator run wrote. */
interface Generated {
	root: string;
}

/** The front matter a stub needs to be written. */
const FRONTMATTER = s.object({ to: s.string() });

/** How many runs have written a folder, which names the next one. */
const RUNS = { count: 0 };

/** Writes the stubs of {@link FILES} for each library under a folder removed when the process ends. */
async function workspace(): Promise<Workspace> {
	await loadPlop();
	let root = mkdtempSync(join(tmpdir(), "blueprint-bench-"));
	process.on("exit", () => rmSync(root, { recursive: true, force: true }));
	for (let folder of ["blueprint", "plop", "hygen/module/new", "out"]) {
		mkdirSync(join(root, folder), { recursive: true });
	}
	for (let { name, to, body } of FILES) {
		writeFileSync(join(root, "blueprint", `${name}.stub`), `---\nto: ${to}\n---\n${body}`);
		writeFileSync(join(root, "plop", `${name}.hbs`), toPlop(body));
		writeFileSync(
			join(root, "hygen/module/new", `${name}.ejs.t`),
			`---\nto: ${toHygen(to)}\n---\n${toHygen(body)}`,
		);
	}
	return { root, values: valuesOf(8) };
}

/** A new folder for one run to write into, created empty so no run finds another's files. */
function freshFolder({ root }: Workspace): string {
	RUNS.count += 1;
	let folder = join(root, "out", String(RUNS.count));
	mkdirSync(folder);
	return folder;
}

/** Reads, renders and writes every blueprint stub of the workspace into a new folder. */
async function runBlueprint(input: Workspace): Promise<Generated> {
	let root = freshFolder(input);
	let folder = join(input.root, "blueprint");
	let files: blueprint.FileToWrite[] = [];
	for (let source of (await readdir(folder)).sort()) {
		let text = await readFile(join(folder, source), "utf8");
		let stub = unwrap(blueprint.parse(text, { schema: FRONTMATTER, source }));
		files.push({
			path: unwrap(blueprint.render(stub.frontmatter.to, input.values)),
			content: unwrap(blueprint.render(stub, input.values)),
			source,
		});
	}
	unwrap(await blueprint.write(unwrap(await blueprint.plan(files, { root }))));
	return { root };
}

/** Runs a plop generator with one `add` action per file into a new folder. */
async function runPlop(input: Workspace): Promise<Generated> {
	let root = freshFolder(input);
	let generator = plop().setGenerator("module", {
		description: "A module",
		prompts: [],
		actions: FILES.map(({ name, to }) => ({
			type: "add",
			path: join(root, toPlop(to)),
			templateFile: join(input.root, "plop", `${name}.hbs`),
		})),
	});
	let { failures } = await generator.runActions({ ...input.values });
	if (failures.length > 0) throw new Error(failures[0]?.error);
	return { root };
}

/** Runs a hygen action from its command line arguments into a new folder, logging nowhere. */
async function runHygen(input: Workspace): Promise<Generated> {
	let root = freshFolder(input);
	let { name, audited, fields } = input.values;
	let flags = [
		...fields.flatMap((field) => ["--fields", field]),
		...(audited ? ["--audited"] : []),
	];
	let result = await runner(["module", "new", "--name", name, ...flags], {
		templates: join(input.root, "hygen"),
		cwd: root,
		logger: new Logger(() => {}),
		createPrompter: () => ({ prompt: () => Promise.reject(new Error("prompted")) }),
	});
	if (!result.success) throw new Error("hygen failed");
	return { root };
}

/** One generator run from stubs on disk to files on disk. */
const GENERATE_CASE: BenchCase = defineCase({
	name: `generate ${FILES.length} files on disk`,
	input: workspace,
	libraries: [
		{ name: "@sdxc/blueprint", run: runBlueprint },
		{ name: "node-plop", package: "node-plop", run: runPlop },
		{ name: "hygen", package: "hygen", run: runHygen },
	] satisfies LibraryDefinition<Workspace>[],
});

/** The text of every file of {@link FILES} a run wrote, by path. */
function written({ root }: Generated): string {
	return FILES.map(({ to }) => {
		let path = to.replace(/\{\{.*\}\}/, "billing-profile");
		return `${path}\n${readFileSync(join(root, path), "utf8")}`;
	}).join("\n");
}

/** Compares rendered text, or the files two generators wrote, character by character. */
function verify(output: unknown, reference: unknown): string | undefined {
	let one = typeof output === "string" ? output : written(output as Generated);
	let other = typeof reference === "string" ? reference : written(reference as Generated);
	if (one === other) return undefined;
	let at = 0;
	while (one[at] === other[at]) at++;
	return `writes ${JSON.stringify(one.slice(at, at + 40))} where the reference has ${JSON.stringify(other.slice(at, at + 40))}`;
}

export const SUITE: Suite = {
	layout: "tables",
	verify,
	external: ["hygen"],
	cases: [
		textCase("render a controller stub", RENDERS, () => ({
			stub: CONTROLLER,
			values: valuesOf(8),
		})),
		textCase(`render a model stub, ${FIELDS} fields`, LIST_RENDERS, () => ({
			stub: MODEL,
			values: valuesOf(FIELDS),
		})),
		compiledCase("render a compiled controller stub", COMPILED_RENDERS, () => ({
			stub: CONTROLLER,
			values: valuesOf(8),
		})),
		compiledCase(`render a compiled model stub, ${FIELDS} fields`, LIST_RENDERS, () => ({
			stub: MODEL,
			values: valuesOf(FIELDS),
		})),
		GENERATE_CASE,
	],
};
