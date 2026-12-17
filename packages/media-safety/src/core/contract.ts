/**
 * The contract every media-safety provider implements: one file or address in, and whether it
 * matches known child abuse material out. An app checks uploads against it and changes provider
 * without changing the check.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { MediaSafetyError } from "./errors.js";

/**
 * What a database files a match under: child sexual abuse material, other material that harms
 * children, or `other` for a category newer than this package. Every one of them is a match.
 */
export type MediaCategory = "csam" | "harmful-abusive-material" | "other";

/** A file as it was received, before resizing or encoding it again, so an exact copy matches. */
export interface MediaFile {
	data: Uint8Array;
	/** Its media type, such as `image/jpeg`. */
	type: string;
}

/** A file the provider downloads itself. The address has to be public. */
export interface MediaAddress {
	url: string | URL;
}

/** What a scanned file matched. */
export interface MediaMatch {
	category: MediaCategory;
	/** The category in the provider's own words, for a log or a report. */
	providerCategory: string;
	/** Whether it is the same file, or looks like one that is known; `null` when not reported. */
	kind: "exact" | "near" | null;
}

/** The outcome of one scan. */
export interface MediaScan {
	/**
	 * What the file matched, or `null`. `null` means no known file matches, and says nothing
	 * about what the file shows: new material is in no database.
	 */
	match: MediaMatch | null;
	/** The file's SHA-256 in lowercase hex, which names it in a report without keeping it. */
	sha256: string;
}

/** Options for one scan. */
export interface ScanOptions {
	/** Gives up on the scan, together with the provider's own timeout. */
	signal?: AbortSignal;
}

/** A service that knows which files are known child abuse material. */
export interface MediaSafety {
	/** The provider's name, for logs. */
	readonly name: string;

	/**
	 * Checks one file. A failure means the file was not checked, so treat it as neither safe nor
	 * a match: hold the upload, or ask for another try.
	 *
	 * @param media - The file, or an address the provider downloads it from.
	 * @returns What it matched, or why it could not be checked.
	 * @example let scan = await safety.scan({ data, type: "image/jpeg" });
	 */
	scan(
		media: MediaFile | MediaAddress,
		options?: ScanOptions,
	): Promise<Result<MediaScan, MediaSafetyError>>;
}
