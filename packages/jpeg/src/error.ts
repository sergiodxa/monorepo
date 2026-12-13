/**
 * Builds the `ImageError` every JPEG failure is reported as, so each module names only the
 * code and the marker or stream at fault.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Failure } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { failure } from "@sdxc/result";

/** The failure for a JPEG that cannot be read, tagged with the `"jpeg"` format. */
export function fail(code: ImageError.Code, message: string): Failure<ImageError> {
	return failure(new ImageError("jpeg", code, message));
}
