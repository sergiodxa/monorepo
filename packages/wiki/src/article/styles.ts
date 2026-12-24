/**
 * A style the article's tags share: sections a printed page shows open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { UtilityMixin } from "@sdxc/u";

import { raw } from "@sdxc/u/general";
import { print } from "@sdxc/u/responsive";
import { detailsContent } from "@sdxc/u/state";

/** Prints a closed `<details>` with its content, since paper has nothing to press. */
export function printOpen(): UtilityMixin {
	return print(detailsContent(raw({ contentVisibility: "visible", blockSize: "auto" })));
}
