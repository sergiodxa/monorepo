/**
 * The strip of numbers under the landing's opening band.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import Stats, { Stat } from "~/resources/components/stats";

export default {
	four: () => (
		<Stats>
			<Stat label="packages under one scope">94</Stat>
			<Stat label="RFCs the packages follow">71</Stat>
			<Stat label="components in @sdxc/ui">312</Stat>
			<Stat label="styling utilities in @sdxc/u">1,204</Stat>
		</Stats>
	),
	two: () => (
		<Stats>
			<Stat label="packages under one scope">94</Stat>
			<Stat label="RFCs the packages follow">71</Stat>
		</Stats>
	),
} satisfies Stories;
