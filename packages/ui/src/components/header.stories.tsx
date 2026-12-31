/**
 * The small heading that names each group of rows in a panel of usage and plan limits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { tabularNums, text, weight } from "@sdxc/u/typography";

import { Header } from "./header.js";
import { Separator } from "./separator.js";

/** One figure of the panel, across from its name. */
function UsageRow(handle: Handle<{ name: string; value: string }>) {
	return () => (
		<div mix={[hstack({ gap: 4, align: "baseline", justify: "between" }), text("sm")]}>
			<span mix={fg("neutral.emphasis")}>{handle.props.name}</span>
			<span mix={[weight("medium"), tabularNums()]}>{handle.props.value}</span>
		</div>
	);
}

export default {
	twoGroups: () => (
		<div mix={[vstack({ gap: 4, align: "stretch" }), maxIs("22rem")]}>
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Header>Metered usage</Header>
				<UsageRow name="Requests" value="4.2 M" />
				<UsageRow name="Bandwidth" value="318 GB" />
				<UsageRow name="Build minutes" value="1,240" />
			</div>
			<Separator />
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Header>Plan limits</Header>
				<UsageRow name="Included requests" value="5 M" />
				<UsageRow name="Overage rate" value="$0.40 / M" />
			</div>
		</div>
	),
} satisfies Stories;
