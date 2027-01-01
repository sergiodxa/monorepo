/**
 * The monorepo's CI, run by `sdxc ci` on a laptop and by GitHub Actions alike: typegen, the
 * doctor, `bun check` and the commit bodies, then every workspace's tests as one matrix entry
 * each. A green local run signs the commit off, and the hosted workflow skips a signed commit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { access, readdir } from "node:fs/promises";
import { join } from "node:path";

import type { PackageManifest, Runner, Workspace } from "@sdxc/ci";

import { defineCI } from "@sdxc/ci";
import { isFailure } from "@sdxc/result";

/** The suites outside any workspace (`test/`, `scripts/`, `cli/`, the repo checks), as an entry. */
const ROOT_SUITE = { name: "root", path: "root", inputs: ["**"] };

/**
 * What every app's `typegen` command reads: the Worker config and committed variables it types,
 * the command line that runs it, and the lockfile that pins `cf` and `wrangler`, whose versions
 * decide the runtime types written beside the bindings.
 */
const TYPEGEN_INPUTS = [
	"apps/*/cloudflare.config.ts",
	"apps/*/wrangler.jsonc",
	"apps/*/.env.example",
	"apps/*/package.json",
	"apps/*/bootstrap/cli.ts",
	"apps/*/app/commands/**",
	"apps/*/app/initializers/**",
	"packages/cli/src/**",
	"package.json",
	"bun.lock",
];

/**
 * Bytes reserved for a Vitest browser suite (Chromium plus the suite process). Declared rather
 * than sampled, so concurrency stays predictable under the run's memory budget.
 */
const BROWSER_TEST_MEMORY = "2GB";

/**
 * Vitest workers a local test entry runs with, and the concurrency slots it holds, so the
 * entries running at once add up to about one worker per core. A CI host runs one entry per
 * machine, and Vitest there keeps its own default of a worker per core.
 */
export const LOCAL_TEST_WORKERS = 2;

/** How one workspace's test entry runs on `runner`: its command and the slots it holds. */
export interface TestStep {
	command: string;
	weight: number;
}

/**
 * The test step for `target` (`--project root` or a quoted workspace path). Locally every
 * entry shares one machine, so each caps its workers and holds that many slots of the run's
 * concurrency, which `--concurrency` sets and defaults to the core count.
 */
export function testStep(target: string, runner: Runner): TestStep {
	if (runner === "remote") return { command: `bun run test ${target}`, weight: 1 };
	return {
		command: `bun run test ${target} --maxWorkers=${LOCAL_TEST_WORKERS}`,
		weight: LOCAL_TEST_WORKERS,
	};
}

/**
 * The root files a workspace's tests load: the manifests and lockfile that decide what is
 * installed, the Bun, TypeScript and Vitest configuration, the dependency patches, and the
 * shared helpers in `test/`. The root's documents stay out, so editing one replays every entry,
 * and the step hashes only its workspace's share of `bun.lock`.
 */
const ROOT_TEST_INPUTS = [
	"package.json",
	"bun.lock",
	"bunfig.toml",
	"tsconfig.json",
	"vite.config.ts",
	"patches/**",
	"test/**",
];

/**
 * The cache inputs of a test entry over a workspace whose own `inputs` end in the root's files
 * (`*`): its files and its dependencies', with the root narrowed to {@link ROOT_TEST_INPUTS}.
 */
export function testInputs(inputs: readonly string[]): string[] {
	return [...inputs.filter((input) => input !== "*"), ...ROOT_TEST_INPUTS];
}

/**
 * The git-ignored files `typegen` writes, per app: `wrangler types` writes beside a
 * `wrangler.jsonc`, `cf workers types` under `.cloudflare/types`. A cached pass counts only while
 * they still hold what it left, since the checks and tests after it compile against them.
 */
async function typegenOutputs(files: (glob: string) => Promise<string[]>): Promise<string[]> {
	let wrangler = await files("apps/*/wrangler.jsonc");
	let cf = await files("apps/*/cloudflare.config.ts");
	return [
		...wrangler.map((config) => config.replace(/wrangler\.jsonc$/, "worker-configuration.d.ts")),
		...cf.map((config) => config.replace(/cloudflare\.config\.ts$/, ".cloudflare/types")),
	];
}

/**
 * Doctor's key: every file in the tree, plus the variables that make it also check commit
 * messages, which GitHub Actions sets for the whole run.
 */
const DOCTOR_CACHE = { env: ["SDXC_COMMIT_RANGE", "SDXC_COMMIT_MSG_FILE"] };

/**
 * The commits a local run checks. The Commits step runs every time: this range names other
 * commits as either end moves while every file stays the same, so no file key can stand for it.
 */
const LOCAL_COMMIT_RANGE = "origin/main..HEAD";

/** An app's committed example variables and the git-ignored `.dev.vars` its tests read. */
export interface DevVars {
	example: string;
	devVars: string;
}

/**
 * The apps among `examples` without a `.dev.vars`, which the run fills from `.env.example`: a
 * CI host and a fresh `--worktree` checkout have none, and a developer's own file stays as it is.
 */
export async function missingDevVars(
	root: string,
	examples: readonly string[],
): Promise<DevVars[]> {
	let pairs = examples.map((example) => ({
		example,
		devVars: example.replace(/\.env\.example$/, ".dev.vars"),
	}));
	let present = await Promise.all(
		pairs.map(({ devVars }) =>
			access(join(root, devVars)).then(
				() => true,
				() => false,
			),
		),
	);
	return pairs.filter((_, index) => !present[index]);
}

/** The kit binary this checkout runs doctor through, so a scoped app doctor needs no global `sdxc`. */
const KIT_BIN = "packages/kit/src/bin.ts";

/**
 * The command that runs doctor inside one app. The kit binary is addressed from the checkout's
 * `root`, since the command runs with the app's directory as its working directory.
 */
export function appDoctorCommand(root: string): string[] {
	return ["bun", join(root, KIT_BIN), "doctor"];
}

/**
 * What a scoped run checks outside any workspace: the code, which imports packages and so can
 * break with any of them, and the documents, whose formatting no workspace's check reads.
 */
const ROOT_CHECK_PATHS = ["test", "scripts", ".config", "docs", ".claude"];

/**
 * Root Markdown files, named one by one. `vp check` receives an argument list, so a `*.md`
 * pattern reaches it as a literal path and the lint step finds nothing to read.
 *
 * @param root - The checkout root.
 * @returns The Markdown file names in that folder.
 */
export async function rootMarkdown(root: string): Promise<string[]> {
	let names = await readdir(root);
	return names.filter((name) => name.endsWith(".md")).sort();
}

/**
 * The workspaces a run's static checks cover: every one, or the scoped ones with their
 * dependents, since a package's change can break the types of whatever imports it.
 */
export function scopedWorkspaces<Item extends Pick<Workspace, "name" | "path" | "dependents">>(
	all: readonly Item[],
	scope: readonly string[] | null,
): Item[] {
	if (scope === null) return [...all];
	let kept = new Set(
		all.flatMap((ws) => (scope.includes(ws.path) ? [ws.name, ...ws.dependents] : [])),
	);
	return all.filter((ws) => kept.has(ws.name));
}

/** Whether an app has the command line that writes its types; a desktop app has none to write. */
export function hasTypegen(manifest: PackageManifest): boolean {
	let scripts = manifest.scripts;
	return typeof scripts === "object" && scripts !== null && "cli" in scripts;
}

export default defineCI(async (ci) => {
	let missing = await missingDevVars(ci.root, await ci.files("apps/*/.env.example"));
	await ci.step(
		"Example secrets",
		async (step) => {
			for (let { example, devVars } of missing) {
				let copied = await step.run(["cp", example, devVars]);
				if (isFailure(copied)) return copied;
			}
		},
		{ halt: true },
	);

	let all = await ci.workspaces();
	let scoped = scopedWorkspaces(all, ci.scope);
	let scopedApps = scoped.filter((ws) => ws.path.startsWith("apps/"));
	let typedApps = scopedApps.filter((ws) => hasTypegen(ws.manifest));

	if (ci.scope === null) {
		await ci.step("Typegen", "bun --filter '*' cli typegen", {
			halt: true,
			cache: { inputs: TYPEGEN_INPUTS, outputs: await typegenOutputs((glob) => ci.files(glob)) },
		});
	} else if (typedApps.length > 0) {
		await ci.step(
			"Typegen",
			async (step) => {
				for (let app of typedApps) {
					let ran = await step.run(["bun", "--filter", `./${app.path}`, "cli", "typegen"]);
					if (isFailure(ran)) return ran;
				}
			},
			{
				halt: true,
				cache: {
					inputs: TYPEGEN_INPUTS,
					outputs: await typegenOutputs((glob) => ci.files(glob)),
				},
			},
		);
	}

	await ci.parallel("Static checks", [
		() => {
			if (ci.scope === null) {
				return ci.step("Doctor", "bun run doctor", { cache: DOCTOR_CACHE });
			}
			return ci.step(
				"Doctor",
				async (step) => {
					for (let app of scopedApps) {
						let ran = await step.run(appDoctorCommand(ci.root), { cwd: app.path });
						if (isFailure(ran)) return ran;
					}
				},
				{ cache: DOCTOR_CACHE },
			);
		},
		() => {
			/**
			 * `bunx vp check <paths>` formats, lints and type-checks only those paths, which is safe
			 * for a scoped run. `bunx` finds the binary when CI has not put `node_modules/.bin` on
			 * PATH. A full run keeps `bun check` so the whole tree stays one step.
			 */
			if (ci.scope === null) {
				return ci.step("Check", "bun run check", { cache: true });
			}
			let paths = scoped.map((ws) => ws.path);
			return ci.step(
				"Check",
				async (step) => {
					let markdown = await rootMarkdown(ci.root);
					return await step.run([
						"bunx",
						"vp",
						"check",
						...ROOT_CHECK_PATHS,
						...markdown,
						...paths,
					]);
				},
				{ cache: true },
			);
		},
		() =>
			ci.step(
				"Stories",
				async (step) => {
					for (let ws of scoped.filter((ws) => ws.has("**/*.stories.tsx"))) {
						let ran = await step.run(["bun", "run", "stories", "check"], { cwd: ws.path });
						if (isFailure(ran)) return ran;
					}
				},
				{ cache: true },
			),
		() =>
			ci.step("Commits", "bun packages/kit/src/bin.ts doctor --only commits", {
				env: ci.runner === "local" ? { SDXC_COMMIT_RANGE: LOCAL_COMMIT_RANGE } : {},
			}),
	]);

	let tested = all.filter((ws) => ws.has("**/*.test.{ts,tsx}"));
	await ci.matrix(
		"Tests",
		[ROOT_SUITE, ...tested],
		async (suite) => {
			let target = suite === ROOT_SUITE ? "--project root" : `"${ci.root}/${suite.path}/"`;
			let browser =
				suite !== ROOT_SUITE &&
				"has" in suite &&
				typeof suite.has === "function" &&
				(suite.has("**/*.browser.test.ts") || suite.has("**/*.browser.test.tsx"));
			let { command, weight } = testStep(target, ci.runner);
			await ci.step(`Tests for ${suite.path}`, command, {
				cache:
					suite === ROOT_SUITE
						? { inputs: suite.inputs }
						: { inputs: testInputs(suite.inputs), lockfile: [suite.path] },
				memory: browser ? BROWSER_TEST_MEMORY : undefined,
				weight,
			});
		},
		{ key: (suite) => suite.path },
	);

	if (ci.status === "passing") await ci.signoff("All systems go. Ready to push.");
	else ci.failure("CI failed. Do not push.", "Fix the steps above and run `sdxc ci` again.");
});
