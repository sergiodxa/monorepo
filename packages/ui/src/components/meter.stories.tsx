/**
 * How much of a plan is used, with the amount beside each name, and the bar in every color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Header } from "./header.js";
import { Meter } from "./meter.js";

/** Every color the filled part takes. */
const COLORS = ["brand", "neutral", "success", "warning", "danger"] as const;

export default {
	planUsage: () => (
		<div mix={[vstack({ gap: 5, align: "stretch" }), maxIs("22rem")]}>
			<Header mix={m(0)}>Usage this month</Header>
			<Meter>
				<div mix={hstack({ gap: 2, justify: "between" })}>
					<span mix={[text("sm"), weight("medium"), fg("neutral.emphasis")]}>Storage</span>
					<Meter.ValueLabel>4.5 GB of 10 GB</Meter.ValueLabel>
				</div>
				<Meter.Indicator value={45} max={100} aria-label="Storage used" />
			</Meter>
			<Meter>
				<div mix={hstack({ gap: 2, justify: "between" })}>
					<span mix={[text("sm"), weight("medium"), fg("neutral.emphasis")]}>Bandwidth</span>
					<Meter.ValueLabel>920 GB of 1 TB</Meter.ValueLabel>
				</div>
				<Meter.Indicator color="danger" value={92} max={100} aria-label="Bandwidth used" />
			</Meter>
			<Meter>
				<div mix={hstack({ gap: 2, justify: "between" })}>
					<span mix={[text("sm"), weight("medium"), fg("neutral.emphasis")]}>Seats</span>
					<Meter.ValueLabel>8 of 10 in use</Meter.ValueLabel>
				</div>
				<Meter.Indicator
					color="success"
					value={8}
					low={3}
					high={9}
					optimum={10}
					max={10}
					aria-label="Seats in use"
				/>
			</Meter>
		</div>
	),
	colors: () => (
		<div mix={[vstack({ gap: 4, align: "stretch" }), maxIs("22rem")]}>
			{COLORS.map((color, index) => (
				<Meter.Indicator
					key={color}
					color={color}
					value={30 + index * 15}
					max={100}
					aria-label={color}
				/>
			))}
		</div>
	),
} satisfies Stories;
