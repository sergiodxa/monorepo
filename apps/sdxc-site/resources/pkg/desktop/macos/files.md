---
title: Read, write and watch files
description: Read and write any file the user can reach through lazy file and folder handles, stream large ones, list and glob folders, watch them for changes, and keep access with bookmarks.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Files and storage
    order: 2
order: 31
lastUpdated: 2026-12-07
outcomes:
    - "How to read, write, stream and copy files from a route, with a missing file as a value"
    - "How to list, glob and watch a folder for changes"
    - "How to keep access to a file the user picked across launches with a bookmark"
---

The `files` module reads and writes files anywhere the user can reach, off the main thread. A
`file(path)` or `dir(path)` handle reads nothing until you call a method, paths may start with
`~`, binary data is a `Uint8Array`, and a missing file fails with `not-found` as a value. This
guide builds the storage of a notes app that keeps each note as a Markdown file in a vault folder.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Read a file

`files.file(path)` answers a handle. `text()` reads UTF-8, `json()` parses it, and `bytes()`
answers a `Uint8Array`. `name` is the path as given and `type` the MIME type its extension
implies:

```typescript {% title="app/http/controllers/note.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.note, async (ctx) => {
	let note = files.file(`~/Documents/Vault/${ctx.params.slug}.md`);
	let text = await note.text();
	if (isFailure(text)) {
		let status = text.error.code === "not-found" ? 404 : 500;
		return new Response(text.error.message, { status });
	}
	return new Response(text.data, { headers: { "Content-Type": note.type } });
});
```

`slice(start, end)` reads a byte range, with negative values counted from the end as
`Blob.slice` does, and reads only when asked. Use it to sniff a header without loading the file:

```typescript {% title="app/services/attachments.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];

export async function isPNG(path: string): Promise<boolean> {
	let header = await files.file(path).slice(0, 4).bytes();
	if (isFailure(header)) return false;
	return PNG_SIGNATURE.every((byte, index) => header.data[index] === byte);
}
```

`exists()` answers whether a file is at the path, and `stat()` its `size`, `created`, `modified`
and `type` (`file`, `directory` or `symlink`).

## Serve a large file

`stream()` answers a `ReadableStream` that reads 1 MiB at a time, as the consumer asks, so a large
file never sits in memory whole. Hand it to a `Response`:

```typescript {% title="app/http/controllers/attachment.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.attachment, async (ctx) => {
	let attachment = files.file(`~/Documents/Vault/attachments/${ctx.params.name}`);
	let info = await attachment.stat();
	if (isFailure(info)) return new Response(null, { status: 404 });
	return new Response(attachment.stream(), {
		headers: {
			"Content-Type": attachment.type,
			"Content-Length": String(info.data.size),
		},
	});
});
```

## Write a file

`files.write(destination, data)` replaces what is at the destination and answers the bytes
written. It writes to a temporary file and moves it into place, so a reader never sees half a
file, and creates missing folders; turn either off with `{ atomic: false }` or
`{ createPath: false }`. It takes text, bytes, a `Blob`, a `Response` body, or another file's
handle to copy:

```typescript {% title="app/services/vault.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";

export async function saveNote(slug: string, body: string) {
	return files.write(`~/Documents/Vault/${slug}.md`, body);
}

export async function downloadCover(slug: string, url: string, signal: AbortSignal) {
	let response = await fetch(url, { signal });
	if (!response.ok) return null;
	let written = await files.write(`~/Documents/Vault/covers/${slug}.jpg`, response);
	return isFailure(written) ? null : written.data;
}

export async function duplicateNote(from: string, to: string) {
	return files.write(
		`~/Documents/Vault/${to}.md`,
		files.file(`~/Documents/Vault/${from}.md`),
	);
}
```

A handle's own `write(data)` does the same for its path, and `delete()` removes the file.

## Write piece by piece

`file.writer()` buffers chunks and sends them in order, flushing on its own past
`highWaterMark` bytes (1 MiB by default). With `append: true` it adds to the end of the file,
which suits a log:

```typescript {% title="app/services/activity.ts" %}
import * as files from "@sdxc/desktop/macos/files";

export async function logActivity(lines: string[]) {
	let log = files
		.file("~/Library/Logs/Notes/activity.log")
		.writer({ append: true });
	for (let line of lines) log.write(`${new Date().toISOString()} ${line}\n`);
	return log.end();
}
```

`write()` answers the chunk's size at once; a failed flush surfaces through the next `flush()` or
`end()`, which answer the bytes written or the first failure.

## Copy, move and delete

`files.cp(from, to)` copies a file, or a folder with `{ recursive: true }`, replacing what is at
`to`. `files.rename(from, to)` moves or renames; the folder of `to` must exist:

```typescript {% title="app/services/vault.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";

export async function backUpVault() {
	let stamp = new Date().toISOString().slice(0, 10);
	return files.cp("~/Documents/Vault", `~/Documents/Vault Backups/${stamp}`, {
		recursive: true,
	});
}

export async function archiveNote(slug: string) {
	let archive = files.dir("~/Documents/Vault/Archive");
	let created = await archive.create();
	if (isFailure(created)) return created;
	return files.rename(
		`~/Documents/Vault/${slug}.md`,
		archive.file(`${slug}.md`).name,
	);
}
```

## List and glob a folder

`files.dir(path)` answers a folder handle with `exists()`, `create()` (with its parents),
`delete()` (with everything inside), and `file(name)` and `dir(name)` for paths inside it.
`list()` answers an async iterable of entries, read a page at a time; without `recursive` they
arrive sorted by name. `glob(pattern)` answers the matching file paths, with `*`, `?`, `**`,
`{a,b}` and `[abc]`:

```typescript {% title="app/services/vault.ts" %}
import type { DirectoryEntry } from "@sdxc/desktop/macos/files";

import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";

export async function folders(): Promise<DirectoryEntry[]> {
	let entries = await files.dir("~/Documents/Vault").list({ hidden: false });
	if (isFailure(entries)) return [];
	let found: DirectoryEntry[] = [];
	for await (let entry of entries.data) {
		if (entry.type === "directory") found.push(entry);
	}
	return found;
}

export async function allNotes(): Promise<string[]> {
	let matches = await files.dir("~/Documents/Vault").glob("**/*.{md,txt}");
	if (isFailure(matches)) return [];
	return Array.fromAsync(matches.data);
}
```

A missing folder fails `list()` or `glob()` at the start. Breaking out of the loop early closes
the listing. `glob` skips names that start with a dot unless you pass `{ dot: true }`.

## Watch for changes

`dir(path).watch()` answers an async iterable of changes, each with its `type` (`create`,
`modify`, `delete` or `rename`), absolute `path` and `kind`. It runs until the `signal` aborts or
the loop breaks. A `rename` arrives for both the old and the new path, so check which exists:

```typescript {% title="app/services/vault-watch.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import { isFailure, isSuccess } from "@sdxc/result";

import { reindex, unindex } from "~/app/models/search";

export async function watchVault(signal: AbortSignal): Promise<void> {
	let changes = await files
		.dir("~/Documents/Vault")
		.watch({ recursive: true, signal });
	if (isFailure(changes)) return;
	for await (let change of changes.data) {
		if (change.kind !== "file" || !change.path.endsWith(".md")) continue;
		let present = await files.file(change.path).exists();
		if (change.type === "delete" || (isSuccess(present) && !present.data))
			await unindex(change.path);
		else await reindex(change.path);
	}
}
```

`latency` (100 ms by default) groups a burst of changes into one batch. A folder that covers too
much of the Mac, such as `/`, a volume, the home folder or its `Library`, fails with `invalid`, and
the watched folder being deleted ends the loop. `file(path).watch({ signal })` follows one file;
an atomic save arrives as a `rename` into place.

## Keep access with bookmarks

`files.bookmark(path)` answers bookmark data, a `Uint8Array` that follows the file when it moves
or is renamed and survives a quit. In the App Sandbox it also keeps the access the user granted by
picking the file in a panel. `files.resolveBookmark(data)` answers the file's current `path` and
regains that access for the rest of the run. Store the fresh `bookmark` it answers when `stale` is
`true`:

```typescript {% title="app/services/vault-location.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";

import { readSetting, writeSetting } from "~/app/models/settings";

export async function chooseVault(signal: AbortSignal): Promise<string | null> {
	let folder = await dialogs.open({ select: "directories", signal });
	if (isFailure(folder) || folder.data === null) return null;
	let data = await files.bookmark(folder.data);
	if (isFailure(data)) return null;
	await writeSetting("vault", data.data);
	return folder.data;
}

export async function vaultPath(): Promise<string | null> {
	let saved = await readSetting("vault");
	if (saved === null) return null;
	let resolved = await files.resolveBookmark(saved);
	if (isFailure(resolved)) return null;
	if (resolved.data.stale) await writeSetting("vault", resolved.data.bookmark);
	return resolved.data.path;
}
```

A sandboxed build (`sandbox: true` in `defineApp`, or `build --app-store`) can reach files the
user picks or drops and `~/Downloads`; everything else outside its container needs a bookmark from
an earlier pick. A direct build reaches any file the user can.

## Failures

| Code        | What it means for you                                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `not-found` | Nothing is at the path, or a bookmarked file was deleted. Create it, or tell the user it is gone.                                                             |
| `denied`    | macOS refused access, such as a sandboxed app outside what the user picked. Ask with a panel and keep a bookmark.                                             |
| `invalid`   | The bytes are not UTF-8 or JSON, a file call got a folder or a folder call a file, a `Response` body was already read, or a watch covers too much of the Mac. |
| `aborted`   | A watch's `signal` aborted.                                                                                                                                   |
| `failed`    | The disk refused the operation, such as a full volume.                                                                                                        |

A page of a `list()` or `glob()` after the first throws its `NativeError` from the loop, since the
iterable has no `Result` to carry it.

## Pattern: Save a note without losing edits from another app

Compare the file's modified date with the one you read before writing, so an edit made in another
editor while the note was open is never overwritten.

```typescript {% title="app/models/vault-notes.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Result } from "@sdxc/result";

import * as files from "@sdxc/desktop/macos/files";
import { failure, isFailure, success } from "@sdxc/result";

export interface OpenNote {
	path: string;
	body: string;
	modified: number;
}

export async function openNote(path: string): Promise<Result<OpenNote, NativeError>> {
	let note = files.file(path);
	let [text, info] = await Promise.all([note.text(), note.stat()]);
	if (isFailure(text)) return text;
	if (isFailure(info)) return info;
	return success({ path, body: text.data, modified: info.data.modified.getTime() });
}

export async function saveNote(
	note: OpenNote,
	body: string,
): Promise<Result<OpenNote, NativeError | Error>> {
	let handle = files.file(note.path);
	let info = await handle.stat();
	if (isFailure(info) && info.error.code !== "not-found") return info;
	if (!isFailure(info) && info.data.modified.getTime() !== note.modified) {
		return failure(
			new Error(`${note.path} changed on disk since you opened it.`),
		);
	}
	let written = await handle.write(body);
	if (isFailure(written)) return written;
	return openNote(note.path);
}
```

## Pattern: Keep a search index in step with a folder

Index every note at launch, then follow the folder for as long as the app runs, stopping the watch
with one `AbortController`.

```typescript {% title="app/services/indexer.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import { isFailure, isSuccess } from "@sdxc/result";

import type { SearchIndex } from "~/app/models/search";

export function startIndexer(vault: string, index: SearchIndex): () => void {
	let controller = new AbortController();
	void run(vault, index, controller.signal);
	return () => controller.abort();
}

async function run(vault: string, index: SearchIndex, signal: AbortSignal) {
	let folder = files.dir(vault);
	let notes = await folder.glob("**/*.md");
	if (isFailure(notes)) return;
	for await (let path of notes.data) await indexFile(index, path);
	let changes = await folder.watch({ recursive: true, latency: 500, signal });
	if (isFailure(changes)) return;
	for await (let change of changes.data) {
		if (change.kind === "file" && change.path.endsWith(".md")) {
			await indexFile(index, change.path);
		}
	}
}

async function indexFile(index: SearchIndex, path: string) {
	let text = await files.file(path).text();
	if (isSuccess(text)) index.put(path, text.data);
	else if (text.error.code === "not-found") index.remove(path);
}
```

## Where to go next

Ask the user for a path with [Dialogs](/pkg/desktop/guides/macos/dialogs), preview a file with
[Quick Look](/pkg/desktop/guides/macos/quick-look), or keep records in
[SQLite](/pkg/desktop/guides/macos/sqlite) instead of files.
