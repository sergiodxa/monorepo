/**
 * Files anywhere the user can reach, read and written off the main thread through a lazy
 * `file(path)` handle and `write(destination, data)`. Paths may start with `~`, binary data
 * is a `Uint8Array`, large files stream in chunks, and a missing file fails with `not-found`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import { base64ToBuffer, bytesToBase64 } from "../base64.js";

import { call, NativeError } from "./call.js";

/** How `write` lands on disk. */
export interface WriteOptions {
	/**
	 * Writes to a temporary file and moves it into place, so a reader never sees half a file.
	 *
	 * @default true
	 */
	atomic?: boolean;
	/**
	 * Creates the missing folders above the file first.
	 *
	 * @default true
	 */
	createPath?: boolean;
}

/** What `stat` reports about a file, folder or symbolic link, which it reads without following. */
export interface FileStat {
	/** In bytes. */
	size: number;
	created: Date;
	modified: Date;
	type: "file" | "directory" | "symlink";
}

/** Anything `write` accepts: text as UTF-8, bytes, a `Blob` or `Response` body, or a file to copy. */
export type FileData = string | ArrayBuffer | ArrayBufferView | Blob | Response | NativeFile;

/** The readable part of a file, or of a byte range of it from `slice`. */
export interface FileSlice {
	/** The path the handle was created with, `~` kept as given. */
	readonly name: string;
	/** The MIME type the name's extension implies, `application/octet-stream` when unknown. */
	readonly type: string;
	/** The UTF-8 text. Fails with `invalid` when the bytes are not UTF-8. */
	text(): Promise<Result<string, NativeError>>;
	/** The text parsed as JSON. Fails with `invalid` when it does not parse. */
	json(): Promise<Result<unknown, NativeError>>;
	bytes(): Promise<Result<Uint8Array, NativeError>>;
	/**
	 * The bytes in 1 MiB chunks, each read when the consumer asks for it, so a large file
	 * never sits in memory whole. A failed read errors the stream with the `NativeError`.
	 *
	 * @example return new Response(movie.stream(), { headers: { "Content-Type": movie.type } });
	 */
	stream(): ReadableStream<Uint8Array>;
}

/**
 * A reference to the file at a path. Creating one reads nothing, so it can point at a file
 * that does not exist yet; every method reads the disk when called.
 */
export interface NativeFile extends FileSlice {
	/**
	 * The bytes from `start` up to `end`, exclusive, read only when asked for. Negative values
	 * count from the end of the file, as `Blob.slice` does.
	 *
	 * @example let header = await files.file("~/a.png").slice(0, 8).bytes();
	 */
	slice(start?: number, end?: number): FileSlice;
	/** Whether a file is at the path; a folder answers `false`. */
	exists(): Promise<Result<boolean, NativeError>>;
	stat(): Promise<Result<FileStat, NativeError>>;
	/** Replaces the file with `data`, as `write(file, data)` does, answering the bytes written. */
	write(data: FileData, options?: WriteOptions): Promise<Result<number, NativeError>>;
	/**
	 * A buffered writer that sends its chunks in order, the way to write a file piece by piece
	 * or, with `append`, to add to its end.
	 *
	 * @example let log = files.file("~/app.log").writer({ append: true }); log.write("ready\n"); await log.end();
	 */
	writer(options?: WriterOptions): FileWriter;
	/** Deletes the file. A folder fails with `invalid`; remove one with `rm`. */
	delete(): Promise<Result<void, NativeError>>;
}

/** How a `writer` treats the file and when it sends what it buffered. */
export interface WriterOptions {
	/**
	 * Adds to the end of the file; without it the first flush replaces the file. A missing
	 * file is created either way, with its folders.
	 *
	 * @default false
	 */
	append?: boolean;
	/**
	 * Bytes buffered before `write` flushes them on its own.
	 *
	 * @default 1048576
	 */
	highWaterMark?: number;
}

/** Writes to one file, keeping every chunk in the order it was written. */
export interface FileWriter {
	/**
	 * Buffers `chunk` and answers its size in bytes. A flush this triggers reports a failure
	 * through the next `flush` or `end`. Chunks written after `end` are dropped.
	 */
	write(chunk: string | ArrayBuffer | ArrayBufferView): number;
	/** Sends what is buffered, answering the bytes it wrote, or the first failure so far. */
	flush(): Promise<Result<number, NativeError>>;
	/** Flushes and closes the writer. */
	end(): Promise<Result<number, NativeError>>;
}

/** A byte range with `Blob.slice` semantics: `end` exclusive, negatives from the end. */
interface ByteRange {
	start?: number;
	end?: number;
}

/** The stat Swift sends, dates as ISO 8601. */
interface WireStat {
	size: number;
	created: string;
	modified: string;
	type: FileStat["type"];
}

/**
 * A handle on the file at `path`, read and written through its methods.
 *
 * @example let notes = files.file("~/Documents/notes.md"); let text = await notes.text();
 */
export function file(path: string): NativeFile {
	return {
		...fileSlice(path, {}),
		slice: (start, end) => fileSlice(path, { start, end }),
		exists: () => call<boolean>("files", "exists", { path }),
		stat: () => stat(path),
		write: (data, options) => write(path, data, options),
		writer: (options) => createWriter(path, options),
		delete: () => call("files", "rm", { path, recursive: false, force: false }),
	};
}

/** The readable view of `range` of the file at `path`; an empty range is the whole file. */
function fileSlice(path: string, range: ByteRange): FileSlice {
	return {
		name: path,
		type: mimeType(path),
		text: () => readText(path, range),
		json: () => readJSON(path, range),
		bytes: () => readBytes(path, range),
		stream: () => streamBytes(path, range),
	};
}

/**
 * Writes `data` to `destination`, replacing what is there, and answers the bytes written.
 * Text is written as UTF-8, a `Blob` or `Response` as its body, and another file's handle
 * copies that file; a folder's handle fails with `invalid`, since `cp` copies folders.
 *
 * @example await files.write("~/Documents/notes.md", "# Notes");
 * @example await files.write("~/Downloads/logo.png", await fetch(url));
 * @example await files.write("~/Desktop/copy.png", files.file("~/Desktop/shot.png"));
 */
export async function write(
	destination: string | NativeFile,
	data: FileData,
	options: WriteOptions = {},
): Promise<Result<number, NativeError>> {
	let path = typeof destination === "string" ? destination : destination.name;
	let { atomic = true, createPath = true } = options;
	if (typeof data === "string") {
		return call<number>("files", "write", { path, text: data, atomic, createPath });
	}
	if (isNativeFile(data)) {
		return call<number>("files", "copy", { from: data.name, path, recursive: false });
	}
	let bytes = await bytesOf(data);
	if (isFailure(bytes)) return bytes;
	return call<number>("files", "write", {
		path,
		data: bytesToBase64(bytes.data),
		atomic,
		createPath,
	});
}

/**
 * Copies the file, or with `recursive` the folder, at `from` to `to`, replacing what is at
 * `to` in one step and creating its missing folders. A folder without `recursive` fails
 * with `invalid`.
 *
 * @example await files.cp("~/Notes", "~/Backups/Notes", { recursive: true });
 */
export async function cp(
	from: string,
	to: string,
	options: { recursive?: boolean } = {},
): Promise<Result<void, NativeError>> {
	let copied = await call<number | undefined>("files", "copy", {
		from,
		path: to,
		recursive: options.recursive ?? false,
	});
	if (isFailure(copied)) return copied;
	return success(undefined);
}

/** Creates the folder at `path`; with `recursive`, any missing parents too and an existing folder succeeds. */
export async function mkdir(
	path: string,
	options: { recursive?: boolean } = {},
): Promise<Result<void, NativeError>> {
	return call("files", "mkdir", { path, recursive: options.recursive ?? false });
}

/** The names in the folder at `path`, sorted, hidden files included. */
export async function readdir(path: string): Promise<Result<string[], NativeError>> {
	return call<string[]>("files", "readdir", { path });
}

/** How `rm` treats folders and missing paths. */
export interface RemoveOptions {
	/**
	 * Removes a folder with everything in it; a folder fails with `invalid` without it.
	 *
	 * @default false
	 */
	recursive?: boolean;
	/**
	 * Succeeds when nothing is at the path.
	 *
	 * @default false
	 */
	force?: boolean;
}

/** Deletes the file, or with `recursive` the folder, at `path`. */
export async function rm(
	path: string,
	options: RemoveOptions = {},
): Promise<Result<void, NativeError>> {
	let { recursive = false, force = false } = options;
	return call("files", "rm", { path, recursive, force });
}

/** Moves or renames `from` to `to`, replacing what is at `to`. The folder of `to` must exist. */
export async function rename(from: string, to: string): Promise<Result<void, NativeError>> {
	return call("files", "rename", { from, path: to });
}

/** Where a bookmark points now, and the data to store in place of a stale one. */
export interface ResolvedBookmark {
	path: string;
	/** The same data, or fresh data when the file moved or was renamed. */
	bookmark: Uint8Array;
	stale: boolean;
}

/**
 * Bookmark data for `path` that survives a quit and the file being moved. In the App
 * Sandbox it also keeps the access the user granted by picking the file in a panel.
 */
export async function bookmark(path: string): Promise<Result<Uint8Array, NativeError>> {
	let data = await call<string>("files", "bookmark", { path });
	if (isFailure(data)) return data;
	return success(new Uint8Array(base64ToBuffer(data.data)));
}

/**
 * Reopens data from `bookmark()`: answers the file's current path and, in the App Sandbox,
 * regains access to it for the rest of the run. Fails with `not-found` once deleted.
 */
export async function resolveBookmark(
	bookmark: Uint8Array,
): Promise<Result<ResolvedBookmark, NativeError>> {
	let resolved = await call<{ path: string; bookmark: string; stale: boolean }>(
		"files",
		"resolveBookmark",
		{ bookmark: bytesToBase64(bookmark) },
	);
	if (isFailure(resolved)) return resolved;
	return success({
		...resolved.data,
		bookmark: new Uint8Array(base64ToBuffer(resolved.data.bookmark)),
	});
}

/** The stat of `path` with its dates as `Date`s. */
async function stat(path: string): Promise<Result<FileStat, NativeError>> {
	let wire = await call<WireStat>("files", "stat", { path });
	if (isFailure(wire)) return wire;
	return success({
		...wire.data,
		created: new Date(wire.data.created),
		modified: new Date(wire.data.modified),
	});
}

/** Bytes per `stream` chunk and the default `writer` high-water mark. */
const CHUNK_BYTES = 1024 * 1024;

/** The `Content-Type` for common extensions, text types carrying their charset. */
const MIME_TYPES: Record<string, string> = {
	aac: "audio/aac",
	avif: "image/avif",
	bmp: "image/bmp",
	css: "text/css",
	csv: "text/csv",
	epub: "application/epub+zip",
	flac: "audio/flac",
	gif: "image/gif",
	gz: "application/gzip",
	heic: "image/heic",
	htm: "text/html",
	html: "text/html",
	ico: "image/x-icon",
	ics: "text/calendar",
	jpeg: "image/jpeg",
	jpg: "image/jpeg",
	js: "text/javascript",
	json: "application/json",
	m4a: "audio/mp4",
	md: "text/markdown",
	mjs: "text/javascript",
	mov: "video/quicktime",
	mp3: "audio/mpeg",
	mp4: "video/mp4",
	ogg: "audio/ogg",
	otf: "font/otf",
	pdf: "application/pdf",
	png: "image/png",
	rtf: "application/rtf",
	sqlite: "application/vnd.sqlite3",
	svg: "image/svg+xml",
	tar: "application/x-tar",
	tif: "image/tiff",
	tiff: "image/tiff",
	toml: "application/toml",
	ttf: "font/ttf",
	txt: "text/plain",
	vcf: "text/vcard",
	wasm: "application/wasm",
	wav: "audio/wav",
	webm: "video/webm",
	webp: "image/webp",
	woff: "font/woff",
	woff2: "font/woff2",
	xml: "application/xml",
	yaml: "application/yaml",
	yml: "application/yaml",
	zip: "application/zip",
};

/** The MIME type of `path` from its extension, with `charset=utf-8` on text, JSON and XML. */
function mimeType(path: string): string {
	let name = path.slice(path.lastIndexOf("/") + 1);
	let dot = name.lastIndexOf(".");
	let type = dot > 0 ? MIME_TYPES[name.slice(dot + 1).toLowerCase()] : undefined;
	if (type === undefined) return "application/octet-stream";
	let textual =
		type.startsWith("text/") || type === "application/json" || type === "application/xml";
	return textual ? `${type};charset=utf-8` : type;
}

/** The arguments naming `range`, empty for the whole file. */
function rangeArgs(range: ByteRange): ByteRange {
	let args: ByteRange = {};
	if (range.start !== undefined) args.start = range.start;
	if (range.end !== undefined) args.end = range.end;
	return args;
}

/** The bytes of `range` of the file at `path`, decoded from the base64 Swift sends. */
async function readBytes(path: string, range: ByteRange): Promise<Result<Uint8Array, NativeError>> {
	let data = await call<string>("files", "read", { path, ...rangeArgs(range) });
	if (isFailure(data)) return data;
	return success(new Uint8Array(base64ToBuffer(data.data)));
}

/**
 * The UTF-8 text of `range` of the file at `path`. The whole file crosses as a string;
 * a range crosses as bytes and is decoded here, a cut through a character failing `invalid`.
 */
async function readText(path: string, range: ByteRange): Promise<Result<string, NativeError>> {
	if (range.start === undefined && range.end === undefined) {
		return call<string>("files", "readText", { path });
	}
	let bytes = await readBytes(path, range);
	if (isFailure(bytes)) return bytes;
	let decoded = wrap(() => new TextDecoder("utf-8", { fatal: true }).decode(bytes.data));
	if (isFailure(decoded)) return failure(new NativeError("invalid", `${path} is not UTF-8 text.`));
	return decoded;
}

/** The text of `range` parsed as JSON, a syntax error failing with `invalid`. */
async function readJSON(path: string, range: ByteRange): Promise<Result<unknown, NativeError>> {
	let text = await readText(path, range);
	if (isFailure(text)) return text;
	let parsed = wrap((): unknown => JSON.parse(text.data));
	if (isFailure(parsed)) {
		return failure(new NativeError("invalid", `${path} is not JSON: ${parsed.error.message}`));
	}
	return parsed;
}

/**
 * `range` of the file at `path` as a pull stream of `CHUNK_BYTES` reads. A range counted from
 * the end reads the file's size once first; a short read means the file ended.
 */
function streamBytes(path: string, range: ByteRange): ReadableStream<Uint8Array> {
	let position = 0;
	let end: number | undefined;
	return new ReadableStream<Uint8Array>(
		{
			async start(controller) {
				let start = range.start ?? 0;
				end = range.end;
				if (start >= 0 && (end === undefined || end >= 0)) {
					position = start;
					return;
				}
				let info = await stat(path);
				if (isFailure(info)) return controller.error(info.error);
				position = resolveOffset(start, info.data.size);
				end = end === undefined ? info.data.size : resolveOffset(end, info.data.size);
			},
			async pull(controller) {
				let to = end === undefined ? position + CHUNK_BYTES : Math.min(position + CHUNK_BYTES, end);
				if (to <= position) return controller.close();
				let chunk = await readBytes(path, { start: position, end: to });
				if (isFailure(chunk)) return controller.error(chunk.error);
				if (chunk.data.length > 0) controller.enqueue(chunk.data);
				position += chunk.data.length;
				if (position < to) controller.close();
			},
		},
		{ highWaterMark: 0 },
	);
}

/** `offset` counted from the start of a `size`-byte file, a negative one from its end. */
function resolveOffset(offset: number, size: number): number {
	return offset < 0 ? Math.max(size + offset, 0) : Math.min(offset, size);
}

/**
 * A writer for the file at `path` that queues each flush behind the previous one. The
 * first flush replaces the file unless `append` is set; later flushes add to it.
 */
function createWriter(path: string, options: WriterOptions = {}): FileWriter {
	let { append = false, highWaterMark = CHUNK_BYTES } = options;
	let chunks: Uint8Array[] = [];
	let buffered = 0;
	let replace = !append;
	let ended = false;
	let failed: NativeError | undefined;
	let queue: Promise<Result<number, NativeError>> = Promise.resolve(success(0));

	function flush(): Promise<Result<number, NativeError>> {
		let data = concat(chunks, buffered);
		let first = replace;
		chunks = [];
		buffered = 0;
		replace = false;
		queue = queue.then(async () => {
			if (failed !== undefined) return failure(failed);
			if (data.length === 0 && !first) return success(0);
			let written = await call<number>("files", "write", {
				path,
				data: bytesToBase64(data),
				append: !first,
				atomic: false,
				createPath: true,
			});
			if (isFailure(written)) failed = written.error;
			return written;
		});
		return queue;
	}

	return {
		write(chunk) {
			if (ended) return 0;
			let bytes = typeof chunk === "string" ? new TextEncoder().encode(chunk) : viewBytes(chunk);
			chunks.push(bytes);
			buffered += bytes.length;
			if (buffered >= highWaterMark) void flush();
			return bytes.length;
		},
		flush,
		end() {
			ended = true;
			return flush();
		},
	};
}

/** `chunks` joined into one array of `size` bytes. */
function concat(chunks: Uint8Array[], size: number): Uint8Array {
	let joined = new Uint8Array(size);
	let offset = 0;
	for (let chunk of chunks) {
		joined.set(chunk, offset);
		offset += chunk.length;
	}
	return joined;
}

/** The bytes an `ArrayBuffer` or a view over one covers, shared rather than copied. */
function viewBytes(data: ArrayBuffer | ArrayBufferView): Uint8Array {
	if (ArrayBuffer.isView(data))
		return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
	return new Uint8Array(data);
}

/** Whether `data` is a handle from `file()`, the one kind of `FileData` that is a plain object. */
function isNativeFile(data: Exclude<FileData, string>): data is NativeFile {
	if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) return false;
	if (typeof Blob !== "undefined" && data instanceof Blob) return false;
	if (typeof Response !== "undefined" && data instanceof Response) return false;
	return true;
}

/** The bytes of binary `data`; a body that cannot be read, such as a used one, fails `invalid`. */
async function bytesOf(
	data: ArrayBuffer | ArrayBufferView | Blob | Response,
): Promise<Result<Uint8Array, NativeError>> {
	if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) return success(viewBytes(data));
	let body = await wrap(() => data.arrayBuffer());
	if (isFailure(body)) return failure(new NativeError("invalid", body.error.message));
	return success(new Uint8Array(body.data));
}
