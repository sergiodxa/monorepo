/**
 * A phone's bezel around a screen drawn in place: a dark one, and one painted in another color.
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

import { PhoneFrame, screenCorners } from "./phone-frame.js";

/** The chores the screen lists. */
const CHORES = [
	{ label: "Groceries", detail: "Maya · due today" },
	{ label: "Bins out", detail: "Jonah · tonight" },
	{ label: "School pickup", detail: "Ari · 15:30" },
] as const;

/** A phone showing a family's list for the day, at the width a page gives it. */
function ChoresPhone(handle: Handle<{ bezel: string }>) {
	return () => (
		<div mix={css({ inlineSize: "14rem" })}>
			<PhoneFrame bezel={handle.props.bezel}>
				<div
					mix={[
						screenCorners(),
						vstack({ gap: 3, align: "stretch" }),
						p(4),
						css({
							aspectRatio: "9 / 19.5",
							backgroundColor: "var(--ui-surface-raised, var(--ui-bg))",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					]}
				>
					<span mix={[text("xs"), weight("semibold"), fg("neutral.muted")]}>Today</span>
					<span mix={[text("lg"), weight("semibold")]}>Three things left</span>
					<ul
						mix={[
							vstack({ gap: 2, align: "stretch" }),
							css({ listStyle: "none", margin: 0, padding: 0 }),
						]}
					>
						{CHORES.map((chore) => (
							<li
								key={chore.label}
								mix={[
									vstack({ gap: 0.5, align: "start" }),
									p(3),
									rounded("lg"),
									css({ backgroundColor: "color-mix(in oklch, CanvasText 4%, transparent)" }),
								]}
							>
								<span mix={[text("sm"), weight("medium")]}>{chore.label}</span>
								<span mix={[text("xs"), fg("neutral.muted")]}>{chore.detail}</span>
							</li>
						))}
					</ul>
				</div>
			</PhoneFrame>
		</div>
	);
}

export default {
	bezels: () => (
		<div mix={css({ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "2rem" })}>
			<ChoresPhone bezel="#161412" />
			<ChoresPhone bezel="oklch(0.78 0.04 80)" />
		</div>
	),
} satisfies Stories;
