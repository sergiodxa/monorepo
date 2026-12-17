/**
 * Project Arachnid's Shield, run by the Canadian Centre for Child Protection: it compares a file
 * with the material they know, by its exact bytes and by how it looks. Access is free and given
 * to organizations that apply for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurationInput } from "@sdxc/duration";
import type { Result } from "@sdxc/result";

import * as s from "@remix-run/data-schema";
import { APIClient } from "@sdxc/api-client";
import { Base64 } from "@sdxc/crypto";
import { toMs } from "@sdxc/duration";
import { failure, isFailure, success, wrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";

import type {
	MediaCategory,
	MediaMatch,
	MediaSafety,
	MediaScan,
	ScanOptions,
} from "../core/contract.js";
import type { MediaSafetyErrorCode } from "../core/errors.js";

import { MediaSafetyError } from "../core/errors.js";

/** Where the API lives unless another address is given. */
const DEFAULT_BASE_URL = "https://shield.projectarachnid.com/";

/** How long a scan may take, upload included. */
const DEFAULT_TIMEOUT: DurationInput = "30 seconds";

/** What a file that carries no media type is sent as. */
const UNKNOWN_TYPE = "application/octet-stream";

/** The classification that means the file is not known. */
const NO_KNOWN_MATCH = "no-known-match";

/** A scanned file as the API answers it; fields this package does not read are dropped. */
const SCANNED_MEDIA = s.object({
	sha256_hex: s.string(),
	classification: s.optional(s.nullable(s.string())),
	match_type: s.optional(s.nullable(s.string())),
});

/** What the API says about a request it turned down. */
const REFUSAL = s.object({ detail: s.string() });

/** A parsed JSON body, whatever its shape, as the input `validate` checks it from. */
type ValidateInput = Parameters<typeof validate>[0];

/** The HTTP side: every call carries the credentials, and no trace header leaves the app. */
class ShieldClient extends APIClient {
	protected override propagateTrace = "none" as const;

	#authorization: string;

	/**
	 * @param baseURL - Where the API lives.
	 * @param credentials - The username and password, joined by a colon.
	 */
	constructor(baseURL: URL, credentials: string) {
		super(baseURL);
		this.#authorization = `Basic ${Base64.encode(new TextEncoder().encode(credentials))}`;
	}

	/** Signs each request. */
	protected override async before(request: Request): Promise<Request> {
		request.headers.set("Authorization", this.#authorization);
		return request;
	}

	/** Sends a file, or the address of one, to be scanned. */
	scan(media: Blob | URL, signal: AbortSignal): Promise<Response> {
		if (media instanceof URL) {
			return this.post("v1/url/", {
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ url: media.href }),
				signal,
			});
		}
		return this.post("v1/media/", {
			headers: { "Content-Type": media.type || UNKNOWN_TYPE },
			body: media,
			signal,
		});
	}
}

/** The category a classification belongs to; one this package does not know is still a match. */
function toCategory(classification: string): MediaCategory {
	if (classification === "csam") return "csam";
	if (classification === "harmful-abusive-material") return "harmful-abusive-material";
	return "other";
}

/** The match an answer reports, or `null` when the file is not known. */
function toMatch(answer: s.InferOutput<typeof SCANNED_MEDIA>): MediaMatch | null {
	let { classification, match_type: kind } = answer;
	if (!classification || classification === NO_KNOWN_MATCH) return null;
	return {
		category: toCategory(classification),
		providerCategory: classification,
		kind: kind === "exact" || kind === "near" ? kind : null,
	};
}

/** The reason an HTTP status stands for. */
function toCode(status: number): MediaSafetyErrorCode {
	if (status === 401 || status === 403) return "unauthenticated";
	if (status === 429) return "rate_limited";
	return status >= 400 && status < 500 ? "invalid_media" : "unavailable";
}

/** Seconds in a `Retry-After` header, or `undefined` when it holds none. */
function retryAfter(response: Response): number | undefined {
	let seconds = Number(response.headers.get("Retry-After") ?? Number.NaN);
	return Number.isFinite(seconds) ? seconds : undefined;
}

/**
 * Scans files with Arachnid Shield.
 *
 * @example
 * let shield = new ArachnidShield({ username: env.SHIELD_USERNAME, password: env.SHIELD_PASSWORD });
 */
export class ArachnidShield implements MediaSafety {
	/** The provider's name, for logs. */
	readonly name = "arachnid-shield";

	#client: ShieldClient;
	#timeout: number;

	/** @param options - The credentials the service gave, and what to change about the calls. */
	constructor(options: ArachnidShield.Options) {
		this.#client = new ShieldClient(
			new URL(options.baseURL ?? DEFAULT_BASE_URL),
			`${options.username}:${options.password}`,
		);
		this.#timeout = toMs(options.timeout ?? DEFAULT_TIMEOUT);
	}

	/**
	 * Sends the file, or the address to download it from, and reads what it matched. A video
	 * takes the most serious category of its frames.
	 *
	 * @param media - The file as it was received, or a public address.
	 * @param options - A signal that gives up before the timeout does.
	 */
	async scan(
		media: Blob | URL,
		options: ScanOptions = {},
	): Promise<Result<MediaScan, MediaSafetyError>> {
		let timeout = AbortSignal.timeout(this.#timeout);
		let signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
		let interrupted = (cause: Error) =>
			options.signal?.aborted
				? failure(new MediaSafetyError("The scan was given up", { code: "aborted", cause }))
				: failure(
						new MediaSafetyError("Arachnid Shield did not answer", { code: "unavailable", cause }),
					);

		let sent = await wrap(() => this.#client.scan(media, signal));
		if (isFailure(sent)) return interrupted(sent.error);

		let response = sent.data;
		let body = await wrap(() => response.text());
		if (isFailure(body)) return interrupted(body.error);

		let json = await wrap(async () => JSON.parse(body.data) as ValidateInput);
		let { status } = response;
		if (!response.ok) {
			let refusal = isFailure(json) ? json : await validate(json.data, REFUSAL);
			let detail = isFailure(refusal) ? "" : `: ${refusal.data.detail}`;
			return failure(
				new MediaSafetyError(`Arachnid Shield answered ${status}${detail}`, {
					code: toCode(status),
					status,
					retryAfter: retryAfter(response),
				}),
			);
		}

		let answer = isFailure(json) ? json : await validate(json.data, SCANNED_MEDIA);
		if (isFailure(answer)) {
			return failure(
				new MediaSafetyError("Arachnid Shield answered something else than a scan", {
					code: "invalid_response",
					status,
					cause: answer.error,
				}),
			);
		}
		return success({
			match: toMatch(answer.data),
			sha256: answer.data.sha256_hex.toLowerCase(),
		});
	}
}

/** The types an {@link ArachnidShield} is configured with. */
export namespace ArachnidShield {
	/** Credentials and settings for the service. */
	export interface Options {
		/** The username the service gave with the account. */
		username: string;
		password: string;
		/**
		 * Where the API lives.
		 *
		 * @default "https://shield.projectarachnid.com/"
		 */
		baseURL?: string | URL;
		/**
		 * How long one scan may take, upload included, before it fails as `unavailable`.
		 *
		 * @default "30 seconds"
		 */
		timeout?: DurationInput;
	}
}
