/**
 * A media-safety provider for tests: a file matches when the test said so, and every scan is
 * recorded. Nothing harmful, and no network, is needed to test what an app does about a match.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Hex, sha256 } from "@sdxc/crypto";
import { failure, success, unwrap } from "@sdxc/result";

import type {
	MediaAddress,
	MediaFile,
	MediaMatch,
	MediaSafety,
	MediaScan,
} from "../core/contract.js";
import type { MediaSafetyErrorCode } from "../core/errors.js";

import { MediaSafetyError } from "../core/errors.js";

/** The match a scripted answer reports unless the test describes another. */
const DEFAULT_MATCH: MediaMatch = { category: "csam", providerCategory: "csam", kind: "exact" };

/**
 * Answers scans in the order they were scripted, and then finds nothing.
 *
 * @example
 * let safety = new MemoryMediaSafety();
 * safety.matchNext();
 * let response = await app.fetch(uploadRequest);
 */
export class MemoryMediaSafety implements MediaSafety {
	/** The provider's name, for logs. */
	readonly name = "memory";

	#scans: (MediaFile | MediaAddress)[] = [];
	#answers: (MediaMatch | MediaSafetyErrorCode)[] = [];

	/** Everything scanned so far, oldest first. */
	get scans(): readonly (MediaFile | MediaAddress)[] {
		return this.#scans;
	}

	/** Has the next scan report a match. */
	matchNext(match: Partial<MediaMatch> = {}): this {
		this.#answers.push({ ...DEFAULT_MATCH, ...match });
		return this;
	}

	/** Has the next scan fail, as a provider that is down would. */
	failNext(code: MediaSafetyErrorCode = "unavailable"): this {
		this.#answers.push(code);
		return this;
	}

	/**
	 * Records the scan and gives the next scripted answer. The digest is the file's own, or that
	 * of the address for a file it would have to download.
	 */
	async scan(media: MediaFile | MediaAddress): Promise<Result<MediaScan, MediaSafetyError>> {
		this.#scans.push(media);
		let answer = this.#answers.shift() ?? null;
		if (typeof answer === "string") {
			return failure(new MediaSafetyError(`The scan failed: ${answer}`, { code: answer }));
		}
		let source = "url" in media ? String(media.url) : new Uint8Array(media.data);
		return success({ match: answer, sha256: Hex.encode(unwrap(await sha256(source))) });
	}
}
