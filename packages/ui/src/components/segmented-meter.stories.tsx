/**
 * Hours played per game against the most-played one, every color, and an amount from none to all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { tabularNums, text, weight } from "@sdxc/u/typography";

import { SegmentedMeter } from "./segmented-meter.js";

/** Hours played per game. */
const GAMES = [
	{ title: "Outer Wilds", hours: 420 },
	{ title: "Bell Foundry", hours: 64 },
	{ title: "A Short Hike", hours: 9 },
];

/** Every color the fill comes in. */
const COLORS = ["brand", "neutral", "success", "warning", "danger"] as const;

export default {
	playtime: () => (
		<div mix={[vstack({ gap: 5, align: "stretch" }), is("full"), maxIs("26rem")]}>
			{GAMES.map((game) => (
				<div key={game.title} mix={vstack({ gap: 1.5, align: "stretch" })}>
					<div mix={[hstack({ gap: 2, justify: "between" }), text("sm")]}>
						<span>{game.title}</span>
						<span mix={[tabularNums(), weight("semibold")]}>{game.hours} h</span>
					</div>
					<SegmentedMeter
						value={game.hours}
						max={420}
						segments={20}
						scale="sqrt"
						aria-label={`${game.title} playtime`}
						aria-valuetext={`${game.hours} hours`}
					/>
				</div>
			))}
		</div>
	),
	colors: () => (
		<div mix={[vstack({ gap: 4, align: "stretch" }), is("full"), maxIs("16rem")]}>
			{COLORS.map((color) => (
				<SegmentedMeter
					key={color}
					value={7}
					max={10}
					segments={10}
					color={color}
					aria-label={`In ${color}`}
				/>
			))}
		</div>
	),
	noneToAll: () => (
		<div mix={vstack({ gap: 4, align: "start" })}>
			{[0, 1, 2, 3, 4, 5].map((level) => (
				<SegmentedMeter
					key={level}
					value={level}
					max={5}
					segments={5}
					color="success"
					aria-label="Difficulty"
					mix={css({ inlineSize: "8rem", "--ui-segmented-meter-gap": "4px" })}
				/>
			))}
		</div>
	),
} satisfies Stories;
