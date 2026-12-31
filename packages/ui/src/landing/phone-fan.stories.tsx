/**
 * Three phones fanned out and drifting, with the button that stops them. Where the column is narrow
 * the front phone keeps its size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { vstack } from "@sdxc/u/layout";
import { p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { PhoneFan } from "./phone-fan.js";
import { PhoneFrame, screenCorners } from "./phone-frame.js";

/** One screen of the app: its title, its rows, and how much brand color washes it. */
interface ScreenProps {
	title: string;
	rows: readonly string[];
	wash: number;
}

/** A tall phone screen, clipped to the bezel. */
function Screen(handle: Handle<ScreenProps>) {
	return () => {
		let { rows, title, wash } = handle.props;
		let tint = `color-mix(in oklab, var(--ui-brand-bg-solid) ${wash}%, var(--ui-bg))`;

		return (
			<PhoneFrame bezel="#161412">
				<div
					mix={[
						screenCorners(),
						vstack({ gap: 3, align: "stretch" }),
						p(4),
						css({
							aspectRatio: "9 / 19.5",
							background: `linear-gradient(160deg, ${tint}, var(--ui-surface-raised, var(--ui-bg)))`,
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					]}
				>
					<span mix={[text("xs"), weight("semibold"), fg("neutral")]}>Rooftree</span>
					<span mix={[text("base"), weight("semibold")]}>{title}</span>
					{rows.map((row) => (
						<span
							key={row}
							mix={[
								text("xs"),
								p(2.5, 3),
								rounded("lg"),
								css({ backgroundColor: "color-mix(in oklch, CanvasText 6%, transparent)" }),
							]}
						>
							{row}
						</span>
					))}
				</div>
			</PhoneFrame>
		);
	};
}

export default {
	threeScreens: () => (
		<div mix={css({ maxInlineSize: "36rem", marginInline: "auto", paddingBlock: "1rem" })}>
			<PhoneFan label="Three screens of Rooftree" pauseLabel="Pause the phone animation">
				<PhoneFan.Start>
					<Screen
						title="Lists"
						wash={18}
						rows={["Groceries", "Hardware store", "Camping", "Birthdays"]}
					/>
				</PhoneFan.Start>
				<PhoneFan.Front>
					<Screen
						title="Today"
						wash={28}
						rows={["Bins out", "School pickup", "Call the vet", "Water the plants"]}
					/>
				</PhoneFan.Front>
				<PhoneFan.End>
					<Screen
						title="Meals"
						wash={14}
						rows={["Mon · Lentils", "Tue · Tacos", "Wed · Ramen", "Thu · Leftovers"]}
					/>
				</PhoneFan.End>
			</PhoneFan>
		</div>
	),
} satisfies Stories;
