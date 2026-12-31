/**
 * The button that copies a text of the page, beside the text it copies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CopyButton } from "~/resources/components/copy-button";

export default {
	copy: () => (
		<div>
			<p id="bio">Ada Lovelace writes about machines that weave algebra.</p>
			<CopyButton target="bio" label="Copy" copiedLabel="Copied" />
		</div>
	),
} satisfies Stories;
