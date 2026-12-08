/**
 * Tests `sdxc pkg` as a developer meets it: a bare run lists the packages, a project's installed
 * copy or a workspace's source runs under Bun, anything else installs into a cache with its peers, a
 * typo suggests the intended command without running it, and a package without a command line
 * links to where to request one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import type { Exec } from "@sdxc/cli";

import { ExecError } from "@sdxc/cli";
import { invoke } from "@sdxc/cli/test";
import { failure, success } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import { createSDXC } from "../cli.js";

/** Folders created by the current test, removed after it. */
const FOLDERS: string[] = [];

afterEach(async () => {
	let created = FOLDERS.splice(0);
	await Promise.all(created.map((dir) => rm(dir, { recursive: true, force: true })));
});

/** A folder holding `files`, each path relative to it. */
async function folder(files: Record<string, string>): Promise<string> {
	let root = await mkdtemp(join(tmpdir(), "sdxc-pkg-"));
	FOLDERS.push(root);
	for (let [path, content] of Object.entries(files)) {
		await mkdir(dirname(join(root, path)), { recursive: true });
		await writeFile(join(root, path), content);
	}
	return root;
}

/** The package name a specifier installs, its version range cut off. */
function specifierName(specifier: string): string {
	return specifier.slice(0, specifier.indexOf("@", 1));
}

/**
 * An exec standing in for npm: `bun add` and `npm install` write a manifest for each specifier
 * into the target folder (from `manifests`, or a bare one), and any other command exits `code`.
 * Every command is recorded, so a test asserts the installs as well as the run.
 */
function registry(manifests: Record<string, object>, code = 0): { exec: Exec; calls: string[][] } {
	let calls: string[][] = [];
	let exec: Exec = async (command) => {
		calls.push([...command]);
		let installing = command[1] === "add" || command[1] === "install";
		if (!installing) {
			if (code === 0) return success({ code, stdout: "", stderr: "", output: "" });
			return failure(new ExecError(`exited with ${code}`, { command, code }));
		}
		let target = command[3] ?? "";
		for (let specifier of command.slice(4).filter((arg) => !arg.startsWith("--"))) {
			let name = specifierName(specifier);
			let manifest = manifests[name] ?? { name };
			await mkdir(join(target, "node_modules", name), { recursive: true });
			await writeFile(join(target, "node_modules", name, "package.json"), JSON.stringify(manifest));
		}
		return success({ code: 0, stdout: "", stderr: "", output: "" });
	};
	return { exec, calls };
}

/** A published `@sdxc/qr` manifest, its command line's dependencies as optional peers. */
const QR = {
	name: "@sdxc/qr",
	version: "2026.12.8",
	bin: { "sdxc-qr": "./dist/cli.js" },
	peerDependencies: { "@sdxc/cli": "2026.12.8", remix: "3.2.0" },
	peerDependenciesMeta: { "@sdxc/cli": { optional: true }, remix: { optional: true } },
};

/** A `PATH` holding a `bun` executable, so the run sees Bun installed. */
function pathWithBun(): Promise<string> {
	return folder({ bun: "" });
}

describe("sdxc pkg", () => {
	test("lists every package with a command line when no name is given", async () => {
		let run = await invoke(createSDXC(), ["pkg"], { cwd: await folder({}) });

		expect(run.code).toBe(0);
		expect(run.stdout).toContain("Usage: sdxc pkg <name>");
		expect(run.stdout).toMatch(/\n {2}uuid +generate and validate UUIDs\n/);
	});

	test.each(["--help", "-h", "help"])("answers %s before a name with the listing", async (flag) => {
		let run = await invoke(createSDXC(), ["pkg", flag], { cwd: await folder({}) });

		expect(run.code).toBe(0);
		expect(run.exec).toEqual([]);
		expect(run.stdout).toContain("Usage: sdxc pkg <name>");
		expect(run.stdout).toContain("`sdxc pkg <name> --help` shows its commands");
	});

	test("runs a project's installed copy under Bun with every token after the name", async () => {
		let root = await folder({
			"node_modules/@sdxc/uuid/package.json": JSON.stringify({
				name: "@sdxc/uuid",
				bin: { "sdxc-uuid": "./dist/cli.js" },
			}),
		});
		let binary = join(root, "node_modules/@sdxc/uuid/dist/cli.js");

		let run = await invoke(createSDXC(), ["pkg", "uuid", "v4", "-n", "2", "--json"], {
			cwd: root,
			env: { PATH: await pathWithBun() },
			exec: { [`bun ${binary} v4 -n 2 --json`]: { code: 0 } },
		});

		expect(run.code).toBe(0);
		expect(run.exec[0]?.command).toEqual(["bun", binary, "v4", "-n", "2", "--json"]);
	});

	test("runs a workspace package's source from a folder inside the workspace", async () => {
		let root = await folder({
			"package.json": JSON.stringify({ name: "repo", workspaces: ["packages/*"] }),
			"packages/jwt/package.json": JSON.stringify({
				name: "@sdxc/jwt",
				bin: { "sdxc-jwt": "./src/cli.ts" },
			}),
			"apps/blog/package.json": JSON.stringify({ name: "blog" }),
		});
		let binary = join(root, "packages/jwt/src/cli.ts");

		let run = await invoke(createSDXC(), ["pkg", "@sdxc/jwt", "decode"], {
			cwd: join(root, "apps/blog"),
			env: { PATH: await pathWithBun() },
			exec: { [`bun ${binary} decode`]: { code: 0 } },
		});

		expect(run.code).toBe(0);
	});

	test("installs a package nothing holds into the cache with its peers, then runs it", async () => {
		let cache = await folder({});
		let { exec, calls } = registry({ "@sdxc/qr": QR });

		let run = await invoke(createSDXC(), ["pkg", "sdxc-qr", "encode", "hi"], {
			cwd: await folder({}),
			env: { PATH: await pathWithBun(), XDG_CACHE_HOME: cache },
			exec,
		});

		let target = join(cache, "sdxc/pkg/qr@latest");
		expect(run.code).toBe(0);
		expect(run.stdout).toBe("");
		expect(calls).toEqual([
			["bun", "add", "--cwd", target, "@sdxc/qr@latest"],
			["bun", "add", "--cwd", target, "@sdxc/cli@2026.12.8", "remix@3.2.0"],
			["bun", join(target, "node_modules/@sdxc/qr/dist/cli.js"), "encode", "hi"],
		]);
	});

	test("installs with npm and runs under Node without Bun", async () => {
		let cache = await folder({});
		let { exec, calls } = registry({ "@sdxc/qr": { ...QR, peerDependencies: {} } });

		let run = await invoke(createSDXC(), ["pkg", "qr", "--help"], {
			cwd: await folder({}),
			env: { PATH: await folder({}), XDG_CACHE_HOME: cache },
			exec,
		});

		let target = join(cache, "sdxc/pkg/qr@latest");
		expect(run.code).toBe(0);
		expect(calls).toEqual([
			["npm", "install", "--prefix", target, "--no-audit", "--no-fund", "@sdxc/qr@latest"],
			["node", join(target, "node_modules/@sdxc/qr/dist/cli.js"), "--help"],
		]);
	});

	test("installs the version at the project's release, once", async () => {
		let cache = await folder({});
		let cwd = await folder({
			"package.json": JSON.stringify({
				name: "app",
				dependencies: { "@sdxc/http": "2026.10.25", "@sdxc/result": "2026.10.13" },
			}),
		});
		let { exec, calls } = registry({ "@sdxc/qr": QR });
		let options = { cwd, env: { PATH: await pathWithBun(), XDG_CACHE_HOME: cache }, exec };

		let first = await invoke(createSDXC(), ["pkg", "qr", "encode", "hi"], options);
		let second = await invoke(createSDXC(), ["pkg", "qr", "encode", "hi"], options);

		let target = join(cache, "sdxc/pkg/qr@2026.10.25");
		expect(first.code).toBe(0);
		expect(second.code).toBe(0);
		expect(calls.filter((command) => command[1] === "add")).toEqual([
			["bun", "add", "--cwd", target, "@sdxc/qr@<=2026.10.25"],
			["bun", "add", "--cwd", target, "@sdxc/cli@2026.12.8", "remix@3.2.0"],
		]);
	});

	test("installs a project's version into the cache when the project lacks its peers", async () => {
		let cache = await folder({});
		let root = await folder({
			"node_modules/@sdxc/qr/package.json": JSON.stringify(QR),
			"node_modules/remix/package.json": JSON.stringify({ name: "remix" }),
		});
		let { exec, calls } = registry({ "@sdxc/qr": QR });

		let run = await invoke(createSDXC(), ["pkg", "qr", "decode"], {
			cwd: root,
			env: { PATH: await pathWithBun(), XDG_CACHE_HOME: cache },
			exec,
		});

		let target = join(cache, "sdxc/pkg/qr@2026.12.8");
		expect(run.code).toBe(0);
		expect(calls[0]).toEqual(["bun", "add", "--cwd", target, "@sdxc/qr@2026.12.8"]);
		expect(calls.at(-1)?.[1]).toBe(join(target, "node_modules/@sdxc/qr/dist/cli.js"));
	});

	test("runs a project's copy whose peers the project installs", async () => {
		let root = await folder({
			"node_modules/@sdxc/qr/package.json": JSON.stringify(QR),
			"node_modules/@sdxc/cli/package.json": JSON.stringify({ name: "@sdxc/cli" }),
			"node_modules/remix/package.json": JSON.stringify({ name: "remix" }),
		});
		let { exec, calls } = registry({});

		let run = await invoke(createSDXC(), ["pkg", "qr", "decode"], {
			cwd: root,
			env: { PATH: await pathWithBun(), XDG_CACHE_HOME: await folder({}) },
			exec,
		});

		expect(run.code).toBe(0);
		expect(calls).toEqual([["bun", join(root, "node_modules/@sdxc/qr/dist/cli.js"), "decode"]]);
	});

	test("hands the package's exit code back", async () => {
		let { exec } = registry(
			{ "@sdxc/email-auth": { name: "@sdxc/email-auth", bin: "./cli.js" } },
			1,
		);

		let run = await invoke(createSDXC(), ["pkg", "email-auth", "check", "example.com"], {
			cwd: await folder({}),
			env: { PATH: await folder({}), XDG_CACHE_HOME: await folder({}) },
			exec,
		});

		expect(run.code).toBe(1);
	});

	test("suggests the command a typo most likely meant, and runs nothing", async () => {
		let run = await invoke(createSDXC(), ["pkg", "uiid", "v4", "-n", "3"], {
			cwd: await folder({}),
		});

		expect(run.code).toBe(2);
		expect(run.exec).toEqual([]);
		expect(run.stderr).toContain("Did you mean `sdxc pkg uuid v4 -n 3`?");
	});

	test("points to the list when nothing is close", async () => {
		let run = await invoke(createSDXC(), ["pkg", "zzz"], { cwd: await folder({}) });

		expect(run.code).toBe(2);
		expect(run.stderr).toContain("Run `sdxc pkg` to list them.");
	});

	test("links a package without a command line to a request titled with its name only", async () => {
		let run = await invoke(createSDXC(), ["pkg", "yaml", "parse", "secrets.yaml"], {
			cwd: await folder({}),
		});

		expect(run.code).toBe(2);
		expect(run.stderr).toContain("@sdxc/yaml has no command line yet.");
		expect(run.stderr).toContain(
			"https://github.com/sergiodxa/monorepo/discussions/new?category=ideas&title=Command%20line%20for%20%40sdxc%2Fyaml",
		);
		expect(run.stderr).not.toContain("secrets.yaml");
	});
});
