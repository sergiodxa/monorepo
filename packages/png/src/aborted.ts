/**
 * The error an aborted decode or encode ends with, shared by both so either reports the
 * caller's abort the same way without loading the other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { ImageError } from "@sdxc/image";

/** The failure an aborted decode or encode ends with, carrying the signal's reason. */
export function aborted(signal: AbortSignal): ImageError {
	return new ImageError("png", "aborted", "The PNG work was aborted", { cause: signal.reason });
}
