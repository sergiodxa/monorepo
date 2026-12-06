/**
 * PDFs through PDFKit: metadata and outline, text page by page, a page as a PNG for a
 * preview, and several files merged into one. Pages count from 1 and paths may start
 * with `~`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** An outline (table of contents) entry; `page` is `null` for one that points nowhere. */
export interface OutlineEntry {
	title: string;
	page: number | null;
	children: OutlineEntry[];
}

/** A PDF's page count, metadata and outline; missing metadata is `null`. */
export interface PDFInfo {
	pages: number;
	title: string | null;
	author: string | null;
	subject: string | null;
	creator: string | null;
	encrypted: boolean;
	outline: OutlineEntry[];
}

/** One page's text. */
export interface PageText {
	page: number;
	text: string;
}

/** Opens a password-protected PDF; without it, such a file fails with `locked`. */
export interface PasswordOption {
	password?: string;
}

/** How `render` draws a page. */
export interface RenderOptions extends PasswordOption {
	/** @default 1 */
	page?: number;
	/** Points wide, the height following the page's shape; the page's own width when left out. */
	width?: number;
	/**
	 * Pixels per point, from 1 to 4.
	 * @default 2
	 */
	scale?: number;
}

/** The page count, metadata and outline. Fails with `not-found` or `invalid` for a non-PDF. */
export async function info(
	path: string,
	options: PasswordOption = {},
): Promise<Result<PDFInfo, NativeError>> {
	return call<PDFInfo>("pdf", "info", { path, ...options });
}

/** The text of `pages`, or of every page; a scanned page with no text layer answers `""`. */
export async function text(
	path: string,
	options: PasswordOption & { pages?: number[] } = {},
): Promise<Result<PageText[], NativeError>> {
	return call<PageText[]>("pdf", "text", { path, ...options });
}

/** A page drawn on white as base64 PNG. Fails with `not-found` for a page past the end. */
export async function render(
	path: string,
	options: RenderOptions = {},
): Promise<Result<string, NativeError>> {
	return call<string>("pdf", "render", { path, ...options });
}

/** Writes every page of `paths`, in order, into a new PDF at `out`. */
export async function merge(
	paths: string[],
	out: string,
): Promise<Result<{ path: string; pages: number }, NativeError>> {
	return call<{ path: string; pages: number }>("pdf", "merge", { paths, out });
}
