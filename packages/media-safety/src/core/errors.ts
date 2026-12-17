/**
 * The one failure a scan reports: a normalized reason, whether trying again can help, and what
 * the provider said. A file behind any of them was not checked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Why a file could not be checked. `unauthenticated` is the configuration's to fix,
 * `invalid_media` a file or address the provider cannot read, `unavailable` a provider that is
 * down or did not answer in time, and `invalid_response` an answer this package cannot read.
 */
export type MediaSafetyErrorCode =
	| "unauthenticated"
	| "invalid_media"
	| "rate_limited"
	| "unavailable"
	| "invalid_response"
	| "aborted";

/** Reasons that can go away on their own. */
const RETRYABLE: ReadonlySet<MediaSafetyErrorCode> = new Set<MediaSafetyErrorCode>([
	"rate_limited",
	"unavailable",
]);

/** What is known about a failure when its error is made. */
export interface MediaSafetyErrorOptions extends ErrorOptions {
	code: MediaSafetyErrorCode;
	/** The HTTP status the provider answered with, when it answered. */
	status?: number;
	/** Seconds the provider asked to wait. */
	retryAfter?: number;
}

/**
 * A file that was not checked.
 *
 * @example if (error.retryable) await queue.send({ uploadId });
 */
export class MediaSafetyError extends Error {
	override name = "MediaSafetyError";

	/** The reason, the value to branch on. */
	readonly code: MediaSafetyErrorCode;

	/** The HTTP status the provider answered with, or `null` when it did not answer. */
	readonly status: number | null;

	/** Seconds the provider asked to wait, or `null` when it named none. */
	readonly retryAfter: number | null;

	/** Whether the same scan can succeed later. */
	readonly retryable: boolean;

	/**
	 * @param message - What happened, ready for a log line.
	 * @param options - The reason and what the provider said.
	 */
	constructor(message: string, options: MediaSafetyErrorOptions) {
		super(message, options);
		this.code = options.code;
		this.status = options.status ?? null;
		this.retryAfter = options.retryAfter ?? null;
		this.retryable = RETRYABLE.has(options.code);
	}
}
