/**
 * The about page's figures, a tile for each number worth knowing about the author's work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { gap, grid, gridTemplate, repeat, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { pretty, tabularNums, text, tracking, weight } from "@sdxc/u/typography";

import type { AboutPage } from "~/app/services/about-page";

/** The figures as a row of tiles, each number large in the brand color above what it counts. */
export function Stats(handle: Handle<{ stats: ReadonlyArray<AboutPage.Stat> }>) {
	return () => (
		<dl
			mix={[
				m(0),
				grid(),
				gap(3),
				gridTemplate({ columns: repeat("auto-fit", "minmax(min(100%, 9rem), 1fr)") }),
			]}
		>
			{handle.props.stats.map((stat) => (
				<div
					key={stat.label}
					mix={[
						vstack({ gap: 1 }),
						p(4),
						rounded("lg"),
						border({ width: 1, color: "neutral" }),
						bg("neutral.bg-tint-hover"),
					]}
				>
					<dd
						mix={[
							m(0),
							text("4xl"),
							weight("bold"),
							tracking("tight"),
							tabularNums(),
							fg("brand.emphasis"),
						]}
					>
						{stat.value}
					</dd>
					<dt mix={[text("sm"), fg("neutral.muted"), pretty()]}>{stat.label}</dt>
				</div>
			))}
		</dl>
	);
}
