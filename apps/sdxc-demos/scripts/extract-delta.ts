/**
 * Bakes Delta's own source and history into the build: the files of Delta's folder at HEAD,
 * the last commits touching it with their patches, blame per file and the seeded anchors,
 * as JSON under `resources/generated/delta`, because a Worker has no git and no filesystem.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type {
	DeltaAnchor,
	DeltaBlameRange,
	DeltaCommit,
	DeltaCommitMeta,
	DeltaDocuments,
	DeltaFile,
	DeltaHistory,
	DeltaPatch,
	DeltaRange,
	DeltaTree,
} from "~/app/services/delta/source";

import {
	DELTA_BUDGET_BYTES,
	DELTA_HISTORY_LIMIT,
	DELTA_PATCH_COMMIT_LIMIT,
	DELTA_PATCH_FILE_LIMIT,
	DELTA_ROOT,
	DELTA_ROOT_BEFORE_MOVE,
} from "~/config/delta";
import { ANCHORS } from "~/resources/views/demo-apps/delta/anchors";
import { RANGES } from "~/resources/views/demo-apps/delta/seed/ranges";
import {
	LOG_FORMAT,
	capPatch,
	checkBudget,
	compactBlame,
	parseLog,
	parseNumstat,
	resolveAnchor,
} from "~/scripts/delta";

/** The app's own root. */
const APP = dirname(dirname(fileURLToPath(import.meta.url)));

/** Where the documents are written, and where the loader reads them from. */
const OUTPUT = join(APP, "resources", "generated", "delta");

/** The `git log` record of one path's newest commit: sha, author, date and subject. */
const LAST_FORMAT = "%H%x1f%an%x1f%aI%x1f%s";

main();

/** Reads the pinned commit and writes every document, or stops the build past the budget. */
function main(): void {
	let top = git(["rev-parse", "--show-toplevel"], APP).trim();
	let head = git(["rev-parse", "HEAD"], top).trim();
	let shallow = git(["rev-parse", "--is-shallow-repository"], top).trim() === "true";

	let files = readFiles(top, head);
	let known = new Map<string, DeltaCommitMeta>();
	let history = shallow ? emptyHistory(head) : readHistory(top, head);
	for (let commit of history.commits) known.set(commit.sha, commit);

	let cited = new Map<string, DeltaCommitMeta>();
	let cite = (meta: DeltaCommitMeta) => {
		if (!known.has(meta.sha) && !cited.has(meta.sha)) cited.set(meta.sha, meta);
	};

	let lastCommits = shallow ? {} : readLastCommits(top, head, files, cite);
	let blame = shallow ? {} : readBlame(top, head, files, cite);
	history.cited = [...cited.values()].sort((a, b) => b.date.localeCompare(a.date));

	let patches = shallow ? {} : readPatches(top, history.commits);
	let anchors = readAnchors(top, files, history.commits);
	let ranges = shallow ? {} : readRanges(top, history.commits);

	let documents: DeltaDocuments = {
		tree: { head, files, lastCommits } satisfies DeltaTree,
		history,
		patches,
		blame,
		anchors,
		ranges,
	};
	let serialized = Object.fromEntries(
		Object.entries(documents).map(([name, value]) => [name, JSON.stringify(value)]),
	);
	let budget = checkBudget(serialized, DELTA_BUDGET_BYTES);
	if (!budget.within) {
		console.error(
			`delta: ${budget.bytes} bytes of generated JSON passes the ${DELTA_BUDGET_BYTES}-byte budget; lower DELTA_HISTORY_LIMIT or serve the documents from assets`,
		);
		process.exitCode = 1;
		return;
	}

	mkdirSync(OUTPUT, { recursive: true });
	for (let [name, text] of Object.entries(serialized)) {
		writeFileSync(join(OUTPUT, `${name}.json`), text);
	}
	console.log(
		`delta: ${files.length} files, ${history.commits.length} commits${shallow ? " (shallow clone, no history)" : ""}, ${budget.bytes} bytes at ${head.slice(0, 7)}`,
	);
}

/** Runs git and answers what it printed; a failure stops the build with git's own message. */
function git(args: string[], cwd: string): string {
	return execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

/**
 * Pathspecs that cover Delta's folder now and the folder it occupied before the move, so a
 * log or a diff still sees the commits that touched the old path.
 *
 * @param path A path relative to Delta's root, or `""` for the folder itself.
 */
function deltaPathspecs(path = ""): string[] {
	return [`${DELTA_ROOT}${path}`, `${DELTA_ROOT_BEFORE_MOVE}${path}`];
}

/**
 * Rewrites the pre-move folder to the current one, so numstat and patches stay relative to
 * {@link DELTA_ROOT} whichever path the commit used.
 */
function rewriteDeltaPaths(text: string): string {
	return text.replaceAll(DELTA_ROOT_BEFORE_MOVE, DELTA_ROOT);
}

/** Every file under Delta's folder at `head`, read from the commit rather than the working tree. */
function readFiles(top: string, head: string): DeltaFile[] {
	let paths = git(["ls-tree", "-r", "--name-only", head, "--", DELTA_ROOT], top)
		.split("\n")
		.filter((path) => path.startsWith(DELTA_ROOT));
	return paths
		.map((full) => {
			let text = git(["show", `${head}:${full}`], top);
			return {
				path: full.slice(DELTA_ROOT.length),
				text,
				bytes: Buffer.byteLength(text),
				lines: text.replace(/\r?\n$/, "").split(/\r?\n/).length,
			};
		})
		.sort((a, b) => a.path.localeCompare(b.path));
}

/** The history a shallow clone answers: none, flagged so the commits screen says why. */
function emptyHistory(head: string): DeltaHistory {
	return { head, shallow: true, capped: false, commits: [], cited: [] };
}

/** The newest commits touching Delta's folder, each with the files it changed there. */
function readHistory(top: string, head: string): DeltaHistory {
	let logged = parseLog(
		git(
			[
				"log",
				"-n",
				String(DELTA_HISTORY_LIMIT + 1),
				"--no-merges",
				`--format=${LOG_FORMAT}`,
				head,
				"--",
				...deltaPathspecs(),
			],
			top,
		),
	);
	let capped = logged.length > DELTA_HISTORY_LIMIT;
	let commits: DeltaCommit[] = logged.slice(0, DELTA_HISTORY_LIMIT).map((commit) => ({
		...commit,
		files: parseNumstat(
			rewriteDeltaPaths(
				git(
					[
						"show",
						"--format=",
						"--no-color",
						"-M",
						"--numstat",
						commit.sha,
						"--",
						...deltaPathspecs(),
					],
					top,
				),
			),
			DELTA_ROOT,
		),
	}));
	return { head, shallow: false, capped, commits, cited: [] };
}

/** Each commit's patch limited to Delta's files, with oversized file patches dropped. */
function readPatches(top: string, commits: DeltaCommit[]): Record<string, DeltaPatch> {
	let patches: Record<string, DeltaPatch> = {};
	for (let commit of commits) {
		let output = rewriteDeltaPaths(
			git(
				[
					"show",
					"--format=",
					"--no-color",
					"-M",
					"--histogram",
					"--patch",
					commit.sha,
					"--",
					...deltaPathspecs(),
				],
				top,
			),
		);
		patches[commit.sha] = capCommitPatch(output);
	}
	return patches;
}

/**
 * Every seeded pull request's range found in the history by its first and last subjects: the
 * diff from the first commit's parent to the last, limited to Delta's files, and the commits
 * between. A subject the history no longer holds leaves its range missing.
 */
function readRanges(top: string, commits: DeltaCommit[]): Record<string, DeltaRange> {
	let ranges: Record<string, DeltaRange> = {};
	let bySubject = (subject: string) => commits.find((commit) => commit.subject === subject);
	for (let seed of RANGES) {
		let from = bySubject(seed.from);
		let to = bySubject(seed.to);
		let base = from?.parents[0];
		if (from === undefined || to === undefined || base === undefined) {
			ranges[seed.pull] = { pull: seed.pull, status: "missing" };
			continue;
		}
		let listed = git(
			["rev-list", "--reverse", `${base}..${to.sha}`, "--", ...deltaPathspecs()],
			top,
		)
			.split("\n")
			.filter((sha) => commits.some((commit) => commit.sha === sha));
		let numstat = rewriteDeltaPaths(
			git(["diff", "--no-color", "-M", "--numstat", base, to.sha, "--", ...deltaPathspecs()], top),
		);
		let patch = rewriteDeltaPaths(
			git(
				["diff", "--no-color", "-M", "--histogram", base, to.sha, "--", ...deltaPathspecs()],
				top,
			),
		);
		ranges[seed.pull] = {
			pull: seed.pull,
			status: "resolved",
			base,
			head: to.sha,
			commits: listed,
			files: parseNumstat(numstat, DELTA_ROOT),
			patch: capPatch(patch, DELTA_ROOT, DELTA_PATCH_FILE_LIMIT),
		};
	}
	return ranges;
}

/** The newest commit touching each file and folder, the root included as `""`. */
function readLastCommits(
	top: string,
	head: string,
	files: DeltaFile[],
	cite: (meta: DeltaCommitMeta) => void,
): Record<string, string> {
	let paths = new Set<string>([""]);
	for (let file of files) {
		let parts = file.path.split("/");
		for (let depth = 1; depth <= parts.length; depth++) paths.add(parts.slice(0, depth).join("/"));
	}
	let last: Record<string, string> = {};
	for (let path of paths) {
		let line = lastCommitLine(top, head, path);
		let [sha = "", author = "", date = "", subject = ""] = line.split("\x1f");
		if (sha === "") continue;
		last[path] = sha;
		cite({ sha, author, date, subject });
	}
	return last;
}

/**
 * Caps one commit's patch. A patch past {@link DELTA_PATCH_COMMIT_LIMIT} is dropped whole,
 * which is how the folder copy stays inside the document budget.
 *
 * @param patch The commit patch, already rewritten onto {@link DELTA_ROOT}.
 */
function capCommitPatch(patch: string): DeltaPatch {
	if (Buffer.byteLength(patch) <= DELTA_PATCH_COMMIT_LIMIT) {
		return capPatch(patch, DELTA_ROOT, DELTA_PATCH_FILE_LIMIT);
	}
	let dropped = [
		...new Set(
			patch.split("\n").flatMap((line) => {
				let match = /^diff --git a\/(.+?) b\//.exec(line.replaceAll(DELTA_ROOT, ""));
				return match === null ? [] : [match[1]!];
			}),
		),
	];
	return { text: "", dropped };
}

/**
 * The newest commit that changed `path`. A commit that only copied the folder onto the demo
 * host is skipped, so the file tree still names the commit that last edited the file.
 *
 * @param path A path relative to Delta's root, or `""` for the folder itself.
 */
function lastCommitLine(top: string, head: string, path: string): string {
	if (path === "") {
		return git(
			["log", "-1", `--format=${LAST_FORMAT}`, head, "--", ...deltaPathspecs()],
			top,
		).trim();
	}
	let line = git(
		["log", "-1", `--format=${LAST_FORMAT}`, head, "--", `${DELTA_ROOT}${path}`],
		top,
	).trim();
	let sha = line.split("\x1f")[0] ?? "";
	if (sha === "" || !copiedIn(top, sha, path)) return line;
	let parent = git(["rev-parse", `${sha}^`], top).trim();
	let before = git(
		["log", "-1", `--format=${LAST_FORMAT}`, parent, "--", `${DELTA_ROOT_BEFORE_MOVE}${path}`],
		top,
	).trim();
	return before === "" ? line : before;
}

/**
 * Whether `sha` introduced `path` at the current root by copying it unchanged from the old
 * root. A later restore, such as putting the README back, is an edit of the demo host.
 *
 * @param path A path relative to Delta's root.
 */
function copiedIn(top: string, sha: string, path: string): boolean {
	let status = git(["show", "--name-status", "--format=", sha, "--", `${DELTA_ROOT}${path}`], top);
	let rows = status.split("\n").filter((row) => row !== "");
	if (rows.length === 0 || !rows.every((row) => row.startsWith("A"))) return false;
	let parent = git(["rev-parse", `${sha}^`], top).trim();
	let kind = git(["cat-file", "-t", `${sha}:${DELTA_ROOT}${path}`], top).trim();
	if (kind === "tree") return blobAt(top, parent, `${DELTA_ROOT_BEFORE_MOVE}${path}`) !== undefined;
	let before = blobAt(top, parent, `${DELTA_ROOT_BEFORE_MOVE}${path}`);
	let after = blobAt(top, sha, `${DELTA_ROOT}${path}`);
	return before !== undefined && before === after;
}

/**
 * The blob id of `path` at `sha`, or `undefined` when that commit did not hold the path.
 *
 * @param path A repository path.
 */
function blobAt(top: string, sha: string, path: string): string | undefined {
	try {
		return execFileSync("git", ["rev-parse", `${sha}:${path}`], {
			cwd: top,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"],
		}).trim();
	} catch {
		return undefined;
	}
}

/**
 * Blames one file. An unchanged copy is blamed on the old path at the copy's parent, because
 * `git blame` on the new path stops at the copy. A file edited after the copy is blamed with
 * `-C -C`, which follows the copied lines back.
 *
 * @param path A path relative to Delta's root.
 */
function blameFile(top: string, head: string, path: string): string {
	let added = git(
		["log", "-1", "--diff-filter=A", "--format=%H", head, "--", `${DELTA_ROOT}${path}`],
		top,
	).trim();
	if (added !== "") {
		let parent = git(["rev-parse", `${added}^`], top).trim();
		let before = blobAt(top, parent, `${DELTA_ROOT_BEFORE_MOVE}${path}`);
		let current = blobAt(top, head, `${DELTA_ROOT}${path}`);
		if (before !== undefined && before === current) {
			return git(["blame", "--porcelain", parent, "--", `${DELTA_ROOT_BEFORE_MOVE}${path}`], top);
		}
	}
	return git(["blame", "-C", "-C", "--porcelain", head, "--", `${DELTA_ROOT}${path}`], top);
}

/** Blame for every file at `head`, compacted to runs of lines one commit last changed. */
function readBlame(
	top: string,
	head: string,
	files: DeltaFile[],
	cite: (meta: DeltaCommitMeta) => void,
): Record<string, DeltaBlameRange[]> {
	let blame: Record<string, DeltaBlameRange[]> = {};
	for (let file of files) {
		let reading = compactBlame(blameFile(top, head, file.path));
		blame[file.path] = reading.ranges;
		for (let commit of reading.commits) cite(commit);
	}
	return blame;
}

/**
 * Every seeded anchor resolved against the pinned files; an outdated one keeps its excerpt
 * from the commit whose subject it names.
 */
function readAnchors(
	top: string,
	files: DeltaFile[],
	commits: DeltaCommit[],
): Record<string, DeltaAnchor> {
	let anchors: Record<string, DeltaAnchor> = {};
	for (let seed of ANCHORS) {
		let file = files.find((candidate) => candidate.path === seed.path);
		let written =
			seed.written === undefined
				? undefined
				: commits.find((commit) => commit.subject === seed.written);
		let before = written === undefined ? undefined : readAt(top, written.sha, seed.path);
		anchors[seed.id] = resolveAnchor(
			seed,
			file?.text,
			before === undefined || written === undefined
				? undefined
				: { sha: written.sha, text: before },
		);
	}
	return anchors;
}

/** A Delta file as it was at `sha`, or `undefined` when the commit did not hold it. */
function readAt(top: string, sha: string, path: string): string | undefined {
	for (let root of [DELTA_ROOT, DELTA_ROOT_BEFORE_MOVE]) {
		try {
			return execFileSync("git", ["show", `${sha}:${root}${path}`], {
				cwd: top,
				encoding: "utf8",
				stdio: ["ignore", "pipe", "ignore"],
			});
		} catch {
			continue;
		}
	}
	return undefined;
}
