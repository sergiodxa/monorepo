/**
 * Moving notes between the app and files: a Markdown export or a window as PDF through a
 * save panel, an import through an open panel, a drop or the Dock, a native alert before
 * deleting everything, and Finder or Quick Look on the last export. Saved files join Open Recent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Session } from "remix/session";

import { app, dialogs, dock, files, quickLook, shell, windows } from "@sdxc/desktop/native";
import { isFailure, isSuccess } from "@sdxc/result";

import type { NoteStore } from "~/app/models/notes";
import type { Notice } from "~/app/services/notice";

import { notesFromText, notesToMarkdown } from "~/app/models/notes";
import { syncDesktop } from "~/app/services/desktop";
import { NOTE_MAX_LENGTH } from "~/config/notes";

/** The session key the last export's path is kept under, for the Show in Finder button. */
const LAST_EXPORT_KEY = "last-export";

/** The path of this session's last export, if it made one. */
export function lastExport(session: Session): string | undefined {
	let path = session.get(LAST_EXPORT_KEY);
	return typeof path === "string" ? path : undefined;
}

/** The file name of `path`, for a notice. */
function fileName(path: string): string {
	return path.split("/").pop() ?? path;
}

/**
 * Asks where to save and writes the notes there as Markdown. Answers what to tell the
 * user, or `undefined` when they cancelled the panel.
 */
export async function exportNotes(store: NoteStore, session: Session): Promise<Notice | undefined> {
	let path = await dialogs.saveFile({
		title: "Export notes",
		defaultName: "Notes.md",
		extensions: ["md"],
	});
	if (isFailure(path)) return { kind: "warning", title: "Export failed", body: path.error.message };
	if (path.data === null) return undefined;
	let notes = await store.list();
	let written = await files.writeText(path.data, notesToMarkdown(notes), { atomic: true });
	if (isFailure(written)) {
		return { kind: "warning", title: "Export failed", body: written.error.message };
	}
	session.set(LAST_EXPORT_KEY, path.data);
	await Promise.all([app.addRecentDocument(path.data), representFile(path.data)]);
	return {
		kind: "tip",
		title: `Exported ${notes.length} ${notes.length === 1 ? "note" : "notes"}`,
		body: `Saved as ${fileName(path.data)}.`,
	};
}

/** Shows the file at `path` as the proxy icon of the window the user is working in. */
async function representFile(path: string): Promise<void> {
	let id = await windows.current();
	if (isSuccess(id) && id.data !== null) await windows.setRepresentedFile(id.data, path);
}

/** The extensions an import reads, from the open panel, a drop or the Dock. */
export const IMPORT_EXTENSIONS = ["md", "txt"];

/** Whether `path` names a Markdown or text file an import reads. */
export function isImportable(path: string): boolean {
	let extension = path.split(".").pop()?.toLowerCase() ?? "";
	return path.includes(".") && IMPORT_EXTENSIONS.includes(extension);
}

/**
 * Adds each line of every Markdown or text file in `paths` as a note, keeping each file's
 * top line newest, and skips other files. The dock icon bounces once when it is done.
 */
export async function importFiles(store: NoteStore, paths: string[]): Promise<Notice | undefined> {
	let readable = paths.filter(isImportable);
	if (readable.length === 0) return undefined;
	let count = 0;
	for (let path of readable) {
		let text = await files.readText(path);
		if (isFailure(text)) {
			return { kind: "warning", title: "Import failed", body: text.error.message };
		}
		let imported = notesFromText(text.data, NOTE_MAX_LENGTH);
		for (let note of [...imported].reverse()) await store.add(note.body);
		count += imported.length;
	}
	await Promise.all([syncDesktop(await store.list()), dock.bounce()]);
	let from = readable.length === 1 ? fileName(readable[0] ?? "") : `${readable.length} files`;
	return {
		kind: "tip",
		title: `Imported ${count} ${count === 1 ? "note" : "notes"}`,
		body: `From ${from}.`,
	};
}

/** Asks for a Markdown or text file and adds each of its lines as a note. */
export async function importNotes(store: NoteStore): Promise<Notice | undefined> {
	let picked = await dialogs.openFile({
		title: "Import notes",
		prompt: "Import",
		extensions: IMPORT_EXTENSIONS,
	});
	if (isFailure(picked))
		return { kind: "warning", title: "Import failed", body: picked.error.message };
	let [path] = picked.data ?? [];
	if (path === undefined) return undefined;
	return importFiles(store, [path]);
}

/** Deletes every note once the user confirms in a native alert; Cancel leaves them. */
export async function clearNotes(store: NoteStore): Promise<Notice | undefined> {
	let count = (await store.list()).length;
	if (count === 0) return undefined;
	let answer = await dialogs.message({
		message: `Delete all ${count} notes?`,
		detail: "This can’t be undone.",
		style: "warning",
		buttons: ["Delete All", "Cancel"],
	});
	if (!isSuccess(answer) || answer.data.button !== 0) return undefined;
	await store.clear();
	await syncDesktop([]);
	return { kind: "tip", title: "Deleted every note" };
}

/** Shows the last export in Finder, or beeps when this session has not exported yet. */
export async function revealExport(session: Session): Promise<void> {
	let path = lastExport(session);
	if (path === undefined) {
		await shell.beep();
		return;
	}
	await shell.showInFinder([path]);
}

/** Opens the last export in Quick Look, or beeps when this session has not exported yet. */
export async function quickLookExport(session: Session): Promise<Notice | undefined> {
	let path = lastExport(session);
	if (path === undefined) {
		await shell.beep();
		return undefined;
	}
	let shown = await quickLook.preview([path]);
	return isFailure(shown)
		? { kind: "warning", title: "Quick Look failed", body: shown.error.message }
		: undefined;
}

/**
 * Asks where to save and writes window `id`'s page there as a paginated PDF. Answers what
 * to tell the user, or `undefined` when they cancelled the panel.
 */
export async function savePDF(id: number): Promise<Notice | undefined> {
	let path = await dialogs.saveFile({
		title: "Save as PDF",
		defaultName: "Notes.pdf",
		extensions: ["pdf"],
	});
	if (isFailure(path)) return { kind: "warning", title: "Saving failed", body: path.error.message };
	if (path.data === null) return undefined;
	let pdf = await windows.printToPDF(id);
	if (isFailure(pdf)) return { kind: "warning", title: "Saving failed", body: pdf.error.message };
	let written = await files.write(path.data, pdf.data, { atomic: true });
	if (isFailure(written)) {
		return { kind: "warning", title: "Saving failed", body: written.error.message };
	}
	await app.addRecentDocument(path.data);
	return { kind: "tip", title: "Saved as PDF", body: `Saved as ${fileName(path.data)}.` };
}
