/**
 * The copy button beside the key it copies; a press swaps its icon for a check.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { hstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { CopyButton } from "./copy-button.js";
import { Input } from "./input.js";

export default {
	besideAField: () => (
		<div mix={[hstack({ gap: 2, align: "center" }), maxIs("24rem")]}>
			<Input id="api-key" readOnly value="up_test_4f9c2a7e1b" aria-label="API key" />
			<CopyButton target="api-key" label="Copy API key" copiedLabel="Copied" />
		</div>
	),
} satisfies Stories;
