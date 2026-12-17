/**
 * Checks uploaded images and videos against databases of known child abuse material, through
 * one contract. Each database is a provider with its own entry point, and an in-memory one
 * stands in for them in tests.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export type {
	MediaAddress,
	MediaCategory,
	MediaFile,
	MediaMatch,
	MediaSafety,
	MediaScan,
	ScanOptions,
} from "./core/contract.js";
export type { MediaSafetyErrorCode, MediaSafetyErrorOptions } from "./core/errors.js";

export { MediaSafetyError } from "./core/errors.js";
