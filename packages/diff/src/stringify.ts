/**
 * Writes files and hunks back out as a git-style unified diff, in the header order and number
 * format git uses, so what `parsePatch` read from `git show` comes back byte for byte and the
 * output applies with `git apply`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Hunk, Line, PatchEntry } from "./types.js";

import { quotePath } from "./paths.js";

/** The mode a header falls back to for a one-sided file that names none. */
const REGULAR_FILE = "100644";

/** The newline that ends the previous line, then the marker a line of `kind` starts with. */
function markerOf(kind: Line["kind"]): string {
	if (kind === "context") return "\n ";
	return kind === "add" ? "\n+" : "\n-";
}

/** Writes a hunk range the way git does, dropping the count when it is one. */
function range(start: number, count: number): string {
	return count === 1 ? `${start}` : `${start},${count}`;
}

/** Git ends a `---` or `+++` path holding a space with a tab, so the path's end is unambiguous. */
function tabAfter(name: string, path: string): string {
	return name !== "/dev/null" && path.includes(" ") ? "\t" : "";
}

/**
 * Writes one hunk's header and lines into `out` from `at`, one piece per line that starts with
 * the newline ending the line before it, so joining the pieces copies each line's text once.
 *
 * @returns The index after the last piece written.
 */
function writeHunk(out: string[], at: number, hunk: Hunk): number {
	let section = hunk.section ? ` ${hunk.section}` : "";
	let i = at;
	out[i++] =
		`\n@@ -${range(hunk.oldStart, hunk.oldLines)} +${range(hunk.newStart, hunk.newLines)} @@${section}`;
	for (let line of hunk.lines) {
		out[i++] = line.noNewline
			? `${markerOf(line.kind)}${line.text}\n\\ No newline at end of file`
			: markerOf(line.kind) + line.text;
	}
	return i;
}

/** How many pieces `stringifyPatch` writes for `entries`, so its buffer is sized once. */
function countPieces(entries: readonly PatchEntry[]): number {
	let count = 1;
	for (let entry of entries) {
		count++;
		for (let hunk of entry.hunks) count += 1 + hunk.lines.length;
	}
	return count;
}

/** Appends the mode, similarity, rename and index lines git writes after `diff --git`. */
function writeExtendedHeader(out: string[], entry: PatchEntry): void {
	if (entry.status === "added") {
		out.push(`new file mode ${entry.newMode ?? REGULAR_FILE}`);
	} else if (entry.status === "deleted") {
		out.push(`deleted file mode ${entry.oldMode ?? REGULAR_FILE}`);
	} else if (entry.oldMode && entry.newMode && entry.oldMode !== entry.newMode) {
		out.push(`old mode ${entry.oldMode}`, `new mode ${entry.newMode}`);
	}
	if (entry.similarity !== undefined) out.push(`similarity index ${entry.similarity}%`);
	if (entry.dissimilarity !== undefined) out.push(`dissimilarity index ${entry.dissimilarity}%`);
	if (entry.status === "renamed" || entry.status === "copied") {
		let verb = entry.status === "renamed" ? "rename" : "copy";
		out.push(`${verb} from ${quotePath(entry.oldPath)}`, `${verb} to ${quotePath(entry.newPath)}`);
	}
	if (entry.oldHash !== undefined && entry.newHash !== undefined) {
		let shared =
			entry.status !== "added" &&
			entry.status !== "deleted" &&
			entry.oldMode !== undefined &&
			entry.oldMode === entry.newMode;
		out.push(`index ${entry.oldHash}..${entry.newHash}${shared ? ` ${entry.oldMode}` : ""}`);
	}
}

/**
 * Writes entries as one unified diff. A binary entry gets git's `Binary files … differ` line,
 * and an entry without hunks (a pure rename or a mode change) gets its headers only.
 *
 * @example stringifyPatch([{ oldPath: "a.ts", newPath: "a.ts", status: "modified", binary: false, hunks }]);
 */
export function stringifyPatch(entries: readonly PatchEntry[]): string {
	if (entries.length === 0) return "";
	let out: string[] = [];
	out.length = countPieces(entries);
	let i = 0;
	for (let entry of entries) {
		let oldName = quotePath(`a/${entry.oldPath}`);
		let newName = quotePath(`b/${entry.newPath}`);
		let header = [`diff --git ${oldName} ${newName}`];
		writeExtendedHeader(header, entry);
		let from = entry.status === "added" ? "/dev/null" : oldName;
		let to = entry.status === "deleted" ? "/dev/null" : newName;
		if (entry.binary) {
			header.push(`Binary files ${from} and ${to} differ`);
		} else if (entry.hunks.length > 0) {
			header.push(
				`--- ${from}${tabAfter(from, entry.oldPath)}`,
				`+++ ${to}${tabAfter(to, entry.newPath)}`,
			);
		}
		let lead = i === 0 ? "" : "\n";
		out[i++] = lead + header.join("\n");
		if (!entry.binary) for (let hunk of entry.hunks) i = writeHunk(out, i, hunk);
	}
	out[i++] = "\n";
	out.length = i;
	return out.join("");
}
