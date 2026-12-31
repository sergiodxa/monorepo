/**
 * A line of code with a button to copy it, short and longer than a phone is wide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import Copyable from "~/resources/components/copyable";

export default {
	short: () => <Copyable>https://sdxc.dev/mcp</Copyable>,
	long: () => (
		<Copyable>
			npx add-mcp https://sdxc.dev/mcp --name sdxc --transport http --scope project
		</Copyable>
	),
} satisfies Stories;
