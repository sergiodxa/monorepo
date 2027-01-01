/**
 * Puts another version of the app on disk beside the one being worked on, with its own packages
 * installed, so the two can be drawn on one machine. It sits in a temporary folder and the files of
 * the working copy stay as they are.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { constants, existsSync } from "node:fs";
import { cp, mkdir, mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

/** A version of the app on disk, removed when it is disposed. */
export interface BaseVersion extends AsyncDisposable {
	/** The commit it is at. */
	commit: string;
	/** Absolute paths of the repository's folder now and in that version. */
	tops: { current: string; base: string };
	/** Absolute path of the app's folder in that version; it may not exist there. */
	root: string;
}

/** Runs a program to its end and answers what it printed, or what it complained about. */
async function run(cwd: string, ...command: string[]): Promise<Result<string, Error>> {
	let child = Bun.spawn(command, { cwd, stdin: "ignore", stdout: "pipe", stderr: "pipe" });
	let [stdout, stderr, code] = await Promise.all([
		new Response(child.stdout).text(),
		new Response(child.stderr).text(),
		child.exited,
	]);
	if (code === 0) return success(stdout.trim());
	return failure(new Error(`\`${command.join(" ")}\` failed.\n${(stderr || stdout).trim()}`));
}

/**
 * Checks out the commit where the work in `root` split from `ref`, so what others landed on `ref`
 * since then stays out of the comparison.
 *
 * @param root - Absolute path of the app's folder.
 * @param ref - A branch, a tag or a commit.
 */
export async function checkOutBase(root: string, ref: string): Promise<Result<BaseVersion, Error>> {
	let top = await run(root, "git", "rev-parse", "--show-toplevel");
	if (isFailure(top))
		return failure(new Error("A comparison needs the app to be in a Git repository"));
	let repository = top.data;
	let named = await run(
		root,
		"git",
		"rev-parse",
		"--verify",
		"--end-of-options",
		`${ref}^{commit}`,
	);
	if (isFailure(named)) return failure(new Error(`"${ref}" is not a branch, a tag or a commit`));
	let split = await run(root, "git", "merge-base", named.data, "HEAD");
	let commit = isFailure(split) ? named.data : split.data;

	let folder = await realpath(await mkdtemp(join(tmpdir(), "sdxc-stories-base-")));
	let copy = join(folder, basename(repository));
	async function remove() {
		await run(repository, "git", "worktree", "remove", "--force", copy);
		await rm(folder, { recursive: true, force: true });
	}

	let appRoot = join(copy, relative(repository, await realpath(root)));
	let tops = { current: await realpath(repository), base: copy };
	let base = { commit, tops, root: appRoot, [Symbol.asyncDispose]: remove };
	let ready = await run(repository, "git", "worktree", "add", "--detach", copy, commit);
	if (!isFailure(ready)) ready = await install(copy, appRoot);
	if (!isFailure(ready)) ready = await copyIgnored(root, appRoot);
	if (isFailure(ready)) {
		await remove();
		return ready;
	}
	return success(base);
}

/**
 * Installs that version's packages from the nearest lockfile, without running their scripts or the
 * repository's own, which may change the repository.
 */
async function install(top: string, root: string): Promise<Result<string, Error>> {
	let folder = root;
	while (folder !== top && !existsSync(join(folder, "bun.lock"))) folder = dirname(folder);
	if (!existsSync(join(folder, "package.json"))) folder = root;
	if (!existsSync(join(folder, "package.json"))) return success("");
	let isLocked = existsSync(join(folder, "bun.lock"));
	let how = isLocked ? "--frozen-lockfile" : "--no-save";
	return run(folder, process.execPath, "install", how, "--ignore-scripts");
}

/**
 * Copies the files of the app Git ignores, such as generated code its views import, so they are the
 * same in both versions. Installed packages and dot files stay behind.
 */
async function copyIgnored(root: string, target: string): Promise<Result<string, Error>> {
	if (!existsSync(target)) return success("");
	let flags = ["--others", "--ignored", "--exclude-standard", "--directory", "-z"];
	let listed = await run(root, "git", "ls-files", ...flags);
	if (isFailure(listed)) return listed;
	for (let path of listed.data.split("\0")) {
		let names = path.split("/");
		if (path === "" || names.some((name) => name === "node_modules" || name.startsWith(".")))
			continue;
		let to = join(target, path);
		await mkdir(dirname(to), { recursive: true });
		await cp(join(root, path), to, { recursive: true, mode: constants.COPYFILE_FICLONE });
	}
	return success("");
}
