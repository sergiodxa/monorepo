/**
 * Moving notes between the app and files: a Markdown export or a window as PDF through a
 * save panel, an import through an open panel, a drop or the Dock, a native alert before
 * deleting everything, and Finder, its app or Quick Look on the last export. Saved files join Open Recent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Session } from "remix/session";

import * as app from "@sdxc/desktop/macos/app";
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import * as dock from "@sdxc/desktop/macos/dock";
import * as files from "@sdxc/desktop/macos/files";
import * as quickLook from "@sdxc/desktop/macos/quick-look";
import * as shell from "@sdxc/desktop/macos/shell";
import * as sound from "@sdxc/desktop/macos/sound";
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure, isSuccess } from "@sdxc/result";

import type { NoteStore } from "~/app/models/notes";
import type { Notice } from "~/app/services/notice";

import { notesFromText, notesToMarkdown } from "~/app/models/notes";
import { syncDesktop } from "~/app/services/desktop";
import { errorText } from "~/app/services/notice";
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
export async function exportNotes(
	store: NoteStore,
	session: Session,
	{ t }: I18n,
): Promise<Notice | undefined> {
	let path = await dialogs.save({
		message: t("dialogs.exportTitle"),
		suggestedName: t("dialogs.exportName"),
		types: ["md"],
	});
	if (isFailure(path)) {
		return { kind: "warning", title: t("notices.exportFailed"), body: errorText(t, path.error) };
	}
	if (path.data === null) return undefined;
	let notes = await store.list();
	let written = await files.write(path.data, notesToMarkdown(notes));
	if (isFailure(written)) {
		return { kind: "warning", title: t("notices.exportFailed"), body: errorText(t, written.error) };
	}
	session.set(LAST_EXPORT_KEY, path.data);
	await Promise.all([app.recentDocuments.add(path.data), representFile(path.data)]);
	return {
		kind: "tip",
		title: t("notices.exported", { count: notes.length }),
		body: t("notices.savedAs", { file: fileName(path.data) }),
	};
}

/** Shows the file at `path` as the proxy icon of the window the user is working in. */
async function representFile(path: string): Promise<void> {
	let win = await windows.current();
	if (isSuccess(win) && win.data !== null) await win.data.setFile(path);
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
export async function importFiles(
	store: NoteStore,
	paths: string[],
	intl: I18n,
): Promise<Notice | undefined> {
	let { t } = intl;
	let readable = paths.filter(isImportable);
	if (readable.length === 0) return undefined;
	let count = 0;
	for (let path of readable) {
		let text = await files.file(path).text();
		if (isFailure(text)) {
			return { kind: "warning", title: t("notices.importFailed"), body: errorText(t, text.error) };
		}
		let imported = notesFromText(text.data, NOTE_MAX_LENGTH);
		for (let note of [...imported].reverse()) await store.add(note.body);
		count += imported.length;
	}
	let notes = await store.list();
	await Promise.all([syncDesktop(notes, intl), dock.bounce()]);
	let from =
		readable.length === 1
			? fileName(readable[0] ?? "")
			: t("notices.files", { count: readable.length });
	return {
		kind: "tip",
		title: t("notices.imported", { count }),
		body: t("notices.importedFrom", { source: from }),
	};
}

/** Asks for a Markdown or text file and adds each of its lines as a note. */
export async function importNotes(store: NoteStore, intl: I18n): Promise<Notice | undefined> {
	let picked = await dialogs.open({
		message: intl.t("dialogs.importTitle"),
		prompt: intl.t("dialogs.importPrompt"),
		types: IMPORT_EXTENSIONS,
	});
	if (isFailure(picked)) {
		return {
			kind: "warning",
			title: intl.t("notices.importFailed"),
			body: errorText(intl.t, picked.error),
		};
	}
	if (picked.data === null) return undefined;
	return importFiles(store, [picked.data], intl);
}

/** Deletes every note once the user confirms in a native alert; Cancel leaves them. */
export async function clearNotes(store: NoteStore, intl: I18n): Promise<Notice | undefined> {
	let { t } = intl;
	let count = (await store.list()).length;
	if (count === 0) return undefined;
	let confirmed = await dialogs.confirm({
		message: t("dialogs.clearMessage", { count }),
		detail: t("dialogs.clearDetail"),
		style: "warning",
		confirm: t("dialogs.clearConfirm"),
		cancel: t("dialogs.cancel"),
	});
	if (!isSuccess(confirmed) || !confirmed.data) return undefined;
	await store.clear();
	await syncDesktop([], intl);
	return { kind: "tip", title: t("notices.cleared") };
}

/** Shows the last export in Finder, or beeps when this session has not exported yet. */
export async function revealExport(session: Session): Promise<void> {
	let path = lastExport(session);
	if (path === undefined) {
		await sound.beep();
		return;
	}
	await shell.showInFinder(path);
}

/** The name of the app macOS opens the last export with, or `undefined` without either. */
export async function exportOpener(session: Session): Promise<string | undefined> {
	let path = lastExport(session);
	if (path === undefined) return undefined;
	let opener = await shell.appFor(path);
	return isSuccess(opener) ? opener.data?.name : undefined;
}

/** Opens the last export in the app macOS picks for it, or beeps when this session has not exported yet. */
export async function openExport(session: Session, { t }: I18n): Promise<Notice | undefined> {
	let path = lastExport(session);
	if (path === undefined) {
		await sound.beep();
		return undefined;
	}
	let opened = await shell.openPath(path);
	return isFailure(opened)
		? { kind: "warning", title: t("notices.openRefused"), body: errorText(t, opened.error) }
		: undefined;
}

/** Opens the last export in Quick Look, or beeps when this session has not exported yet. */
export async function quickLookExport(session: Session, { t }: I18n): Promise<Notice | undefined> {
	let path = lastExport(session);
	if (path === undefined) {
		await sound.beep();
		return undefined;
	}
	let shown = await quickLook.preview(path);
	return isFailure(shown)
		? { kind: "warning", title: t("notices.quickLookFailed"), body: errorText(t, shown.error) }
		: undefined;
}

/**
 * Asks where to save and writes window `win`'s page there as a paginated PDF. Answers what
 * to tell the user, or `undefined` when they cancelled the panel.
 */
export async function savePDF(win: windows.AppWindow, { t }: I18n): Promise<Notice | undefined> {
	let path = await dialogs.save({
		message: t("dialogs.pdfTitle"),
		suggestedName: t("dialogs.pdfName"),
		types: ["pdf"],
	});
	if (isFailure(path)) {
		return { kind: "warning", title: t("notices.pdfFailed"), body: errorText(t, path.error) };
	}
	if (path.data === null) return undefined;
	let pdf = await win.printToPDF();
	if (isFailure(pdf))
		return { kind: "warning", title: t("notices.pdfFailed"), body: errorText(t, pdf.error) };
	let written = await files.write(path.data, pdf.data);
	if (isFailure(written)) {
		return { kind: "warning", title: t("notices.pdfFailed"), body: errorText(t, written.error) };
	}
	await app.recentDocuments.add(path.data);
	return {
		kind: "tip",
		title: t("notices.pdfSaved"),
		body: t("notices.savedAs", { file: fileName(path.data) }),
	};
}
