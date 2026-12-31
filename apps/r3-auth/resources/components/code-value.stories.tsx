/**
 * A value to copy or compare: an id, and an address too long for its line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs } from "@sdxc/u/size";

import { CodeValue } from "~/resources/components/code-value";

export default {
	id: () => <CodeValue>0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55</CodeValue>,
	wrapped: () => (
		<div mix={maxIs("16rem")}>
			<CodeValue>https://reader.example.com/auth/callback?environment=production</CodeValue>
		</div>
	),
} satisfies Stories;
