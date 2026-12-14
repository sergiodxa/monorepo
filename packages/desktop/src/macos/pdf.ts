/**
 * PDFs through PDFKit. `open()` answers a document bound to its path and password, which
 * reads the outline, text and search matches, draws a page as a PNG, extracts pages, and
 * answers a data URL for an iframe; `merge()` joins documents. Pages count from 1.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import { base64ToBuffer } from "../base64.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * Why a pdf call failed. A document reads its file again on every call, so any method can
 * answer `not-found`, `invalid` or `locked` when the file changed since `open()`.
 *
 * - `not-found`: there is no file at the path
 * - `invalid`: the file is not a PDF, or an argument is wrong
 * - `locked`: the PDF needs a password, or the one given is wrong
 * - `out-of-range`: a page number below 1 or past the last page
 * - `aborted`: the call's `signal` aborted
 * - `failed`: drawing or writing the PDF failed
 */
export type PDFErrorCode =
	| "not-found"
	| "invalid"
	| "locked"
	| "out-of-range"
	| "aborted"
	| "failed"
	| "unavailable"
	| "bridge";

/** A failed pdf call, its `code` one of the codes this module answers. */
export interface PDFError extends NativeError {
	code: PDFErrorCode;
}

/** A page's number, label and size in points, as it shows after its rotation. */
export interface PDFPage {
	number: number;
	/** The label the PDF prints for the page, such as `iv`; `null` when it has none. */
	label: string | null;
	width: number;
	height: number;
}

/** An outline (table of contents) entry; `page` is `null` for one that points nowhere. */
export interface OutlineEntry {
	title: string;
	page: number | null;
	children: OutlineEntry[];
}

/** One page's text; a scanned page with no text layer answers `""`. */
export interface PageText {
	page: number;
	text: string;
}

/** One place a search found its query. */
export interface SearchMatch {
	page: number;
	/** The text that matched, in the document's own case. */
	text: string;
	/** The match with up to 40 characters on each side, to show it in place. */
	context: string;
}

/** How a call that reads many pages can be stopped. */
export interface SignalOption {
	/** Aborting fails the call with `aborted` and stops the work between pages. */
	signal?: AbortSignal;
}

/** Which pages `text()` reads. */
export interface TextOptions extends SignalOption {
	/** Page numbers to read, in the order given; every page when left out. */
	pages?: number[];
}

/** How `render()` draws a page. */
export interface RenderOptions {
	/** Points wide, the height following the page's shape; the page's own width when left out. */
	width?: number;
	/**
	 * Pixels per point, from 1 to 4.
	 * @default 2
	 */
	scale?: number;
}

/** How `search()` matches. */
export interface SearchOptions extends SignalOption {
	/** @default false */
	caseSensitive?: boolean;
	/**
	 * The most matches to answer, in page order.
	 * @default 100
	 */
	limit?: number;
}

/** What opening a PDF reads: its pages and metadata; missing metadata is `null`. */
export interface PDFInfo {
	/** The absolute path, with a leading `~` expanded. */
	path: string;
	pages: PDFPage[];
	title: string | null;
	author: string | null;
	subject: string | null;
	creator: string | null;
	producer: string | null;
	keywords: string[];
	created: Date | null;
	modified: Date | null;
	encrypted: boolean;
}

/** A document `merge()` joins: a path, or an opened document with its password. */
export type PDFSource = string | PDFDocument;

/** The password each opened document took, out of reach of code that holds the document. */
const PASSWORDS = new WeakMap<PDFDocument, string>();

/** `PDFInfo` as Swift sends it, dates as ISO 8601 strings. */
interface PDFInfoWire extends Omit<PDFInfo, "created" | "modified"> {
	created: string | null;
	modified: string | null;
}

/**
 * An open PDF. Each method reads the file again with the password `open()` took, so the
 * document holds no native state and needs no closing.
 */
export class PDFDocument implements PDFInfo {
	readonly path: string;
	readonly pages: PDFPage[];
	readonly title: string | null;
	readonly author: string | null;
	readonly subject: string | null;
	readonly creator: string | null;
	readonly producer: string | null;
	readonly keywords: string[];
	readonly created: Date | null;
	readonly modified: Date | null;
	/** `true` for a file with a password or permissions; one that only restricts editing opens without a password. */
	readonly encrypted: boolean;

	constructor(info: PDFInfo, password?: string) {
		this.path = info.path;
		this.pages = info.pages;
		this.title = info.title;
		this.author = info.author;
		this.subject = info.subject;
		this.creator = info.creator;
		this.producer = info.producer;
		this.keywords = info.keywords;
		this.created = info.created;
		this.modified = info.modified;
		this.encrypted = info.encrypted;
		if (password !== undefined) PASSWORDS.set(this, password);
	}

	/** The table of contents, empty for a PDF without one. */
	async outline(): Promise<Result<OutlineEntry[], PDFError>> {
		return this.#call<OutlineEntry[]>("outline");
	}

	/**
	 * The text of `pages`, or of every page.
	 * @example let first = await doc.text({ pages: [1] });
	 */
	async text(options: TextOptions = {}): Promise<Result<PageText[], PDFError>> {
		let { signal, ...rest } = options;
		return this.#call<PageText[]>("text", rest, signal);
	}

	/**
	 * `page` drawn on white as PNG bytes, `scale` pixels per point of `width`.
	 * @example let thumbnail = await doc.render(1, { width: 320 });
	 */
	async render(
		page: number,
		options: RenderOptions = {},
	): Promise<Result<Uint8Array<ArrayBuffer>, PDFError>> {
		let png = await this.#call<string>("render", { page, ...options });
		if (isFailure(png)) return png;
		return success(new Uint8Array(base64ToBuffer(png.data)));
	}

	/**
	 * Where `query` appears, in page order, up to `limit` matches.
	 * @example let matches = await doc.search("invoice", { limit: 10 });
	 */
	async search(
		query: string,
		options: SearchOptions = {},
	): Promise<Result<SearchMatch[], PDFError>> {
		let { signal, ...rest } = options;
		return this.#call<SearchMatch[]>("search", { query, ...rest }, signal);
	}

	/**
	 * Writes `pages`, in the order given, into a new PDF at `out`, replacing any file there,
	 * and opens it. Split a document by extracting each range in turn.
	 * @example let chapter = await doc.extract([3, 4, 5], "~/Desktop/chapter-1.pdf");
	 */
	async extract(
		pages: number[],
		out: string,
		options: SignalOption = {},
	): Promise<Result<PDFDocument, PDFError>> {
		let info = await this.#call<PDFInfoWire>("extract", { pages, out }, options.signal);
		if (isFailure(info)) return info;
		return success(new PDFDocument(fromWire(info.data)));
	}

	/**
	 * The file as a `data:application/pdf;base64,…` URL for an `<iframe>` or `<embed>`; an
	 * encrypted file keeps its encryption, so WebKit asks for its password.
	 * @example <iframe src={url} title="Invoice" />
	 */
	async dataURL(): Promise<Result<string, PDFError>> {
		let data = await this.#call<string>("data");
		if (isFailure(data)) return data;
		return success(`data:application/pdf;base64,${data.data}`);
	}

	/** Calls `method` on this document's file with its password. */
	async #call<Value>(
		method: string,
		args: Record<string, unknown> = {},
		signal?: AbortSignal,
	): Promise<Result<Value, PDFError>> {
		return pdfCall<Value>(method, { ...sourceArgs(this), ...args }, signal);
	}
}

/**
 * Opens the PDF at `path`, unlocking it with `password`. Fails with `not-found`, `invalid`
 * for a file that is not a PDF, or `locked` when it needs a password or the one given is wrong.
 * @example let doc = await pdf.open("~/report.pdf", { password });
 */
export async function open(
	path: string,
	options: { password?: string } = {},
): Promise<Result<PDFDocument, PDFError>> {
	let info = await pdfCall<PDFInfoWire>("open", { path, ...options });
	if (isFailure(info)) return info;
	return success(new PDFDocument(fromWire(info.data), options.password));
}

/**
 * Writes every page of `sources`, in order, into a new PDF at `out`, replacing any file
 * there, and opens it. Open a protected source with its password first and pass the
 * document; a protected path fails with `locked`.
 * @example let all = await pdf.merge([cover, "~/body.pdf"], "~/Desktop/combined.pdf");
 */
export async function merge(
	sources: PDFSource[],
	out: string,
	options: SignalOption = {},
): Promise<Result<PDFDocument, PDFError>> {
	let wire = sources.map((source) =>
		typeof source === "string" ? { path: source } : sourceArgs(source),
	);
	let info = await pdfCall<PDFInfoWire>("merge", { sources: wire, out }, options.signal);
	if (isFailure(info)) return info;
	return success(new PDFDocument(fromWire(info.data)));
}

/** Calls the pdf module; Swift answers only the codes `PDFErrorCode` lists. */
async function pdfCall<Value>(
	method: string,
	args: Record<string, unknown>,
	signal?: AbortSignal,
): Promise<Result<Value, PDFError>> {
	return call<Value>("pdf", method, args, { signal }) as Promise<Result<Value, PDFError>>;
}

/** The wire arguments that name `document`'s file and unlock it. */
function sourceArgs(document: PDFDocument): { path: string; password?: string } {
	let password = PASSWORDS.get(document);
	return password === undefined ? { path: document.path } : { path: document.path, password };
}

/** `PDFInfo` with its ISO 8601 dates parsed. */
function fromWire(info: PDFInfoWire): PDFInfo {
	return {
		...info,
		created: info.created === null ? null : new Date(info.created),
		modified: info.modified === null ? null : new Date(info.modified),
	};
}
