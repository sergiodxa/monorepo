/**
 * The icon tile at its three sizes, quiet and in the brand color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BellRingIcon, GaugeIcon, ZapIcon } from "@sdxc/icons";
import { hstack, vstack } from "@sdxc/u/layout";

import { IconWell } from "./icon-well.js";

export default {
	sizesAndTones: () => (
		<div mix={vstack({ gap: 4 })}>
			<div mix={hstack({ gap: 4, align: "center" })}>
				<IconWell size="sm">
					<ZapIcon aria-hidden="true" />
				</IconWell>
				<IconWell>
					<BellRingIcon aria-hidden="true" />
				</IconWell>
				<IconWell size="lg">
					<GaugeIcon aria-hidden="true" />
				</IconWell>
			</div>
			<div mix={hstack({ gap: 4, align: "center" })}>
				<IconWell tone="brand" size="sm">
					<ZapIcon aria-hidden="true" />
				</IconWell>
				<IconWell tone="brand">
					<BellRingIcon aria-hidden="true" />
				</IconWell>
				<IconWell tone="brand" size="lg">
					<GaugeIcon aria-hidden="true" />
				</IconWell>
			</div>
		</div>
	),
} satisfies Stories;
