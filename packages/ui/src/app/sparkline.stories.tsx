/**
 * A trend small enough for a row: a list of monitors with one word reading each line and a gap where
 * one stopped answering, and the same line filled and without its dot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { grid, vstack } from "@sdxc/u/layout";
import { is, maxIs, pb } from "@sdxc/u/size";
import { tabularNums, text, textAlign, weight } from "@sdxc/u/typography";

import { Sparkline } from "./sparkline.js";

/** Four monitors with their last checks' response time in milliseconds. */
const MONITORS = [
	{
		name: "api.acme.dev",
		latest: "142 ms",
		tone: "success",
		state: "Stable",
		values: [140, 138, 145, 141, 139, 143, 140, 144, 142, 139, 141, 143, 140, 138, 141, 142],
	},
	{
		name: "checkout.acme.dev",
		latest: "612 ms",
		tone: "warning",
		state: "Degrading",
		values: [210, 220, 215, 240, 260, 255, 290, 310, 340, 360, 410, 430, 480, 520, 570, 612],
	},
	{
		name: "billing.acme.dev",
		latest: "—",
		tone: "danger",
		state: "Down",
		values: [190, 185, 192, 188, 195, 240, 380, null, null, null, null, null, null, null],
	},
	{
		name: "status.acme.dev",
		latest: "88 ms",
		tone: "neutral",
		state: "Recovered",
		values: [92, 95, 140, 210, 180, 120, 95, 90, 91, 89, 90, 88, 87, 90, 89, 88],
	},
] as const;

/** Signups per day over two weeks. */
const SIGNUPS = [12, 18, 15, 22, 28, 24, 31, 36, 30, 41, 38, 47, 52, 58];

export default {
	monitorRows: () => (
		<div mix={[vstack({ gap: 0, align: "stretch" }), is("100%"), maxIs("40rem")]}>
			{MONITORS.map((monitor) => (
				<div
					key={monitor.name}
					mix={[
						grid(),
						css({
							gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 8rem)",
							alignItems: "center",
							gap: "0.75rem",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
						}),
						pb(2.5),
						text("sm"),
					]}
				>
					<span mix={[weight("medium"), css({ overflowWrap: "anywhere" })]}>{monitor.name}</span>
					<span mix={[tabularNums(), textAlign("end"), fg("neutral.muted")]}>{monitor.latest}</span>
					<Sparkline
						values={monitor.values}
						label={`${monitor.name} response time, ${monitor.state.toLowerCase()}`}
						tone={monitor.tone}
					>
						<Sparkline.State>{monitor.state}</Sparkline.State>
					</Sparkline>
				</div>
			))}
		</div>
	),
	areaAndDot: () => (
		<div mix={[vstack({ gap: 6, align: "stretch" }), is("100%"), maxIs("16rem")]}>
			<Sparkline values={SIGNUPS} label="Signups per day, rising" area />
			<Sparkline values={SIGNUPS} label="Signups per day, rising" />
			<Sparkline values={SIGNUPS} label="Signups per day, rising" dot={false} />
		</div>
	),
} satisfies Stories;
