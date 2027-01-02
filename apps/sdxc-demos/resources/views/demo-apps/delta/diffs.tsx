/**
 * Delta's page of diffs, shared by a commit and a pull request's files: the server ships one
 * HTML body per path, a plain unified fallback, and the file lines the browser needs, and the
 * island paints highlight, split view, expanded context and comments from the address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FilePatch, FileStatus, Hunk } from "@sdxc/diff";
import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { Diff } from "@sdxc/ui/app/diff";
import { Frame } from "remix/component";

import type { DeltaChangedFile, DeltaCommit } from "~/app/services/delta/source";

import {
	commitFiles,
	fileHunks,
	fileLinesAt,
	languageOf,
	rangeFiles,
	rangeHunks,
	readPatch,
	readRange,
} from "~/app/services/delta/source";
import { demoAppFrameHref } from "~/resources/views/demo-apps";

import type { DiffFilePayload } from "./diff-query";

import { SLUG } from "./data";
import { DiffIsland } from "./diff-island";
import { COPY, DIFF_FILE_LABELS, DIFF_LABELS, DIFF_TOOLBAR_LABELS } from "./labels";

export type { DiffFilePayload } from "./diff-query";
export {
	DIFF_VIEW_PARAMS,
	expandedBy,
	local,
	readView,
	withExpansion,
	withLoaded,
} from "./diff-query";

/** Changed lines past which a file waits behind "Load diff". */
export const LARGE_DIFF = 400;

/** The address one of Delta's frames loads from. */
const frameHref = demoAppFrameHref(SLUG);

/** Where a page's diffs come from: one commit's patch, or a pull request's range. */
export interface PatchSource {
	/** The part of the lazy frame that answers one large file: `diff/commit/<sha>`. */
	part: string;
	/** Every file the change touched, with its counts, in the order the patch lists them. */
	files: readonly DeltaChangedFile[];
	/** The parsed headers of the patch the build kept. */
	headers: readonly FilePatch[];
	/** Paths whose patch was dropped for size. */
	dropped: readonly string[];
	/** One file's hunks. */
	hunks: (path: string) => Promise<Hunk[] | undefined>;
	/** One file's lines on the new side, for widening its context; `undefined` when unknown. */
	lines: (path: string) => Promise<string[] | undefined>;
}

/**
 * One commit's patch as a page of diffs reads it, each file's lines on the new side rebuilt
 * from the pinned files for widening its context.
 */
export async function commitSource(commit: DeltaCommit): Promise<PatchSource> {
	let [headers, patch] = await Promise.all([commitFiles(commit.sha), readPatch(commit.sha)]);
	return {
		part: `diff/commit/${commit.sha}`,
		files: commit.files,
		headers: headers ?? [],
		dropped: patch?.dropped ?? [],
		hunks: (path) => fileHunks(commit.sha, path),
		lines: (path) => fileLinesAt(commit.sha, path),
	};
}

/** A dropped file's status, read from its counts since its header went with its patch. */
function guessStatus(file: DeltaChangedFile): FileStatus {
	if (file.oldPath !== undefined) return "renamed";
	return file.deletions === 0 ? "added" : "modified";
}

/**
 * A pull request's range as a page of diffs reads it, each file's lines on the new side
 * rebuilt at the range's last commit; `undefined` when the build holds no such range.
 */
export async function pullSource(pull: number): Promise<PatchSource | undefined> {
	let range = await readRange(pull);
	if (range?.status !== "resolved") return undefined;
	let head = range.head;
	return {
		part: `diff/pull/${pull}`,
		files: range.files,
		headers: (await rangeFiles(pull)) ?? [],
		dropped: range.patch.dropped,
		hunks: (path) => rangeHunks(pull, path),
		lines: (path) => fileLinesAt(head, path),
	};
}

/** One file as the page draws it. */
export interface DiffFileView {
	/** The card's id, the prefix of every line anchor in it. */
	id: string;
	path: string;
	oldPath?: string;
	status: FileStatus;
	additions: number;
	deletions: number;
	binary: boolean;
	tooLarge: boolean;
	/** The default hunks, for the plain fallback and the island's payload. */
	hunks?: Hunk[];
	/** The file on the new side, sent so the island can expand context in place. */
	lines?: string[];
	/** Waits behind "Load diff" until the reader opens it. */
	lazy: boolean;
	language?: string;
	/** The lazy frame's address and the no-script page that names the file as loaded. */
	loadSrc?: string;
	loadHref?: string;
}

/** A page of diffs. */
export interface DiffView {
	view: Diff.View;
	files: DiffFileView[];
	additions: number;
	deletions: number;
}

/** A path as an id fragment: lowercase letters, digits and dashes. */
export function fileId(path: string): string {
	return `diff-${path.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

/**
 * The default unified patch as plain text: hunk headers and signed lines, with no highlight
 * and no per-line comment link, which is what a reader without script sees.
 */
export function plainHunks(hunks: readonly Hunk[]): string {
	let rows: string[] = [];
	for (let hunk of hunks) {
		let oldCount = hunk.oldLines === 1 ? "" : `,${hunk.oldLines}`;
		let newCount = hunk.newLines === 1 ? "" : `,${hunk.newLines}`;
		let section = hunk.section === undefined || hunk.section === "" ? "" : ` ${hunk.section}`;
		rows.push(`@@ -${hunk.oldStart}${oldCount} +${hunk.newStart}${newCount} @@${section}`);
		for (let line of hunk.lines) {
			let sign = " ";
			if (line.kind === "add") sign = "+";
			else if (line.kind === "del") sign = "-";
			rows.push(`${sign}${line.text}`);
		}
	}
	return rows.join("\n");
}

/** JSON for a payload script, with `<` escaped so a line cannot close the tag. */
export function payloadJson(payload: DiffFilePayload): string {
	return JSON.stringify(payload).replaceAll("<", "\\u003c");
}

/** The payload the island reads for one file. */
export function filePayload(file: DiffFileView, comments: boolean): DiffFilePayload | undefined {
	if (file.hunks === undefined) return undefined;
	return {
		path: file.path,
		id: file.id,
		language: file.language,
		hunks: file.hunks,
		lines: file.lines,
		lazy: file.lazy,
		comments,
	};
}

/**
 * Reads one file of a change as the page draws it: the default hunks, the new-side lines the
 * island expands from, or a lazy placeholder for a large file. View queries on `url` are
 * ignored so every address of the path answers the same HTML.
 *
 * @param source Where the change's patch comes from.
 * @param file The file, with its counts.
 * @param url The page's address, used only for the path a load link returns to.
 * @param force Reads a large file's lines even when the card stays collapsed, as its lazy frame does.
 */
export async function readDiffFile(
	source: PatchSource,
	file: DeltaChangedFile,
	url: URL,
	force = false,
): Promise<DiffFileView> {
	let header = source.headers.find((candidate) => candidate.newPath === file.path);
	let tooLarge = source.dropped.includes(file.path);
	let binary = header?.binary === true || file.additions === null;
	let additions = file.additions ?? 0;
	let deletions = file.deletions ?? 0;
	let status = header?.status ?? guessStatus(file);
	let id = fileId(file.path);
	let base: DiffFileView = {
		id,
		path: file.path,
		oldPath:
			file.oldPath ?? (header && header.oldPath !== header.newPath ? header.oldPath : undefined),
		status,
		additions,
		deletions,
		binary,
		tooLarge,
		lazy: false,
		language: languageOf(file.path),
	};
	if (binary || tooLarge || header === undefined) return base;
	let parsed = (await source.hunks(file.path)) ?? [];
	let canWiden = status === "modified" || status === "renamed";
	let lines = canWiden ? await source.lines(file.path) : undefined;
	let large = additions + deletions > LARGE_DIFF;
	if (large && !force) {
		let query = new URLSearchParams();
		query.set("path", file.path);
		query.set("page", url.pathname);
		return {
			...base,
			hunks: parsed,
			lines,
			lazy: true,
			loadSrc: frameHref(`${source.part}?${query}`),
			loadHref: `${url.pathname}?load=${encodeURIComponent(file.path)}#${id}`,
		};
	}
	return {
		...base,
		hunks: parsed,
		lines,
	};
}

/**
 * Reads every file of a change as the page draws it, always as the default unified view.
 *
 * @param source Where the change's patch comes from.
 * @param url The page's address, used only for load links back to this path.
 */
export async function readDiff(source: PatchSource, url: URL): Promise<DiffView> {
	let files = await Promise.all(source.files.map((file) => readDiffFile(source, file, url)));
	return {
		view: "unified",
		files,
		additions: files.reduce((sum, file) => sum + file.additions, 0),
		deletions: files.reduce((sum, file) => sum + file.deletions, 0),
	};
}

/** The page's path with the view set, for the toolbar's switch. */
export function viewHref(url: URL, view: Diff.View): string {
	if (view === "unified") return url.pathname;
	return `${url.pathname}?diff=${view}`;
}

namespace DiffPayload {
	export interface Props {
		payload: DiffFilePayload;
	}
}

/** The JSON island payload for one file, kept out of the fallback's visible text. */
function DiffPayload(handle: Handle<DiffPayload.Props>) {
	return () => (
		<script type="application/json" data-delta-diff-data="" hidden={true}>
			{payloadJson(handle.props.payload)}
		</script>
	);
}

namespace DiffFallback {
	export interface Props<T = unknown> {
		file: DiffFileView;
		comments: boolean;
		extra?: Partial<Diff.FileProps<T>>;
	}
}

/**
 * The no-JS body of one file: the default unified patch as plain text, the payload the island
 * paints from, a slot the island fills, and the threads that do not depend on `comment`.
 */
function DiffFallback<T>(handle: Handle<DiffFallback.Props<T>>) {
	return () => {
		let { comments, extra, file } = handle.props;
		let payload = filePayload(file, comments);
		let threads = extra?.threads ?? [];
		return (
			<div data-delta-diff-fallback="" mix={[raw({ minInlineSize: 0 })]}>
				{file.hunks !== undefined && file.hunks.length > 0 ? (
					<pre
						data-delta-diff-plain=""
						mix={[
							raw({
								margin: 0,
								padding: "0.75rem 1rem",
								overflowX: "auto",
								fontFamily: "var(--ui-font-mono)",
								fontSize: "var(--diff-font-size, 0.75rem)",
								lineHeight: "var(--diff-line-height, 1.25rem)",
								whiteSpace: "pre",
							}),
						]}
					>
						{plainHunks(file.hunks)}
					</pre>
				) : null}
				{payload === undefined ? null : <DiffPayload payload={payload} />}
				<div data-delta-diff-paint="" hidden />
				{extra?.renderThread === undefined
					? null
					: threads.map((thread, index) => {
							let at = extra.threadAt?.(thread);
							return (
								<div
									data-delta-thread=""
									data-side={at?.side}
									data-line={at === undefined ? undefined : String(at.line)}
								>
									{extra.renderThread?.(thread, index)}
								</div>
							);
						})}
			</div>
		);
	};
}

namespace DiffFile {
	export interface Props<T = unknown> {
		file: DiffFileView;
		view: Diff.View;
		comments?: boolean;
		/** What the file's card carries beyond its lines, such as threads and "Viewed". */
		extra?: Partial<Diff.FileProps<T>>;
	}
}

/**
 * Renders one file's card. The server draws the plain fallback; a large file stays closed
 * behind "Load diff". The island paints the real table from the payload.
 */
export function DiffFile<T>(handle: Handle<DiffFile.Props<T>>) {
	return () => {
		let { comments = false, extra, file } = handle.props;
		let payload = filePayload(file, comments);
		return (
			<Diff.File
				id={file.id}
				path={file.path}
				oldPath={file.oldPath}
				status={file.status}
				additions={file.additions}
				deletions={file.deletions}
				binary={file.binary}
				tooLarge={file.tooLarge}
				language={file.language}
				view="unified"
				largeThreshold={LARGE_DIFF}
				body={
					file.lazy ? undefined : <DiffFallback file={file} comments={comments} extra={extra} />
				}
				load={
					file.lazy && file.loadSrc !== undefined ? (
						<>
							<Frame
								src={file.loadSrc}
								loading="lazy"
								fallback={
									<a href={file.loadHref} data-delta-load="" mix={[loadLink()]}>
										{COPY.commit.loadDiff}
									</a>
								}
							/>
							{payload === undefined ? null : <DiffPayload payload={payload} />}
							<div data-delta-diff-paint="" hidden />
						</>
					) : undefined
				}
				labels={DIFF_FILE_LABELS}
				viewed={extra?.viewed}
				collapsed={extra?.collapsed}
			>
				{extra?.children}
			</Diff.File>
		);
	};
}

/** "Load diff" as a quiet outlined button. */
function loadLink() {
	return raw({
		display: "inline-flex",
		alignItems: "center",
		minBlockSize: "2rem",
		paddingInline: "0.75rem",
		border: "1px solid var(--ui-neutral-border)",
		borderRadius: "var(--ui-radius-md)",
		color: "var(--ui-brand-fg, var(--ui-neutral-fg-emphasis))",
		fontWeight: 500,
		textDecoration: "none",
		"&:hover": { backgroundColor: "var(--ui-neutral-bg-tint-hover)" },
	});
}

namespace DiffPage {
	export interface Props<T = unknown> {
		diff: DiffView;
		url: URL;
		/** Controls between the view switch and the progress, such as the change's summary. */
		toolbar?: RemixNode;
		/** Files viewed, for "n / N files viewed". */
		viewed?: number;
		/** What each file's card carries beyond its lines. */
		extra?: (file: DiffFileView) => Partial<Diff.FileProps<T>>;
		/** The page takes review comments, so a line's `+` opens the inline form. */
		comments?: boolean;
		/** Markup after the files inside the diff root, such as the comment form's template. */
		children?: RemixNode;
	}
}

/**
 * Renders the toolbar and every file's card inside one diff root, with the island that paints
 * the view the address asks for. The toolbar's current item is always unified on the server.
 */
export function DiffPage<T>(handle: Handle<DiffPage.Props<T>>) {
	return () => {
		let { children, comments, diff, extra, toolbar, url, viewed } = handle.props;
		return (
			<Diff
				labels={DIFF_LABELS}
				mix={[
					raw({
						"& [data-slot='diff-file-note']:has([data-slot='diff-hunks'])": {
							display: "block",
							padding: 0,
							textAlign: "start",
							"& > p": { display: "none" },
						},
					}),
				]}
			>
				<Diff.Toolbar
					view="unified"
					unifiedHref={viewHref(url, "unified")}
					splitHref={viewHref(url, "split")}
					viewed={viewed}
					total={viewed === undefined ? undefined : diff.files.length}
					labels={DIFF_TOOLBAR_LABELS}
				>
					{toolbar}
				</Diff.Toolbar>
				{diff.files.map((file) => (
					<DiffFile file={file} view={diff.view} comments={comments} extra={extra?.(file)} />
				))}
				{children}
				<DiffIsland comments={comments} />
			</Diff>
		);
	};
}

namespace LazyHunks {
	export interface Props {
		file: DiffFileView;
		comments?: boolean;
	}
}

/**
 * A large file's lazy frame: the same plain fallback and payload as the page, so the frame's
 * HTML stays the same for every view query and the island paints the lines.
 */
export function LazyHunks(handle: Handle<LazyHunks.Props>) {
	return () => {
		let { comments = false, file } = handle.props;
		return <DiffFallback file={file} comments={comments} />;
	};
}
