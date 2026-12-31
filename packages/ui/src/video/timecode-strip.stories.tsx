/**
 * A film's moments on its running time, numbered to match the notes under it, and the plain
 * strip with a few chapters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { TimecodeStrip } from "./timecode-strip.js";
import { formatVideoTime } from "./utils/timeline.js";

/** The film's annotated moments, in seconds, with their notes. */
const MOMENTS = [
	{ at: 760, note: "The tram bell on the downbeat, before anyone speaks." },
	{ at: 2410, note: "The long take up the hill; count the windows." },
	{ at: 4185, note: "She tunes the piano a quarter-tone flat, on purpose." },
	{ at: 6120, note: "The last shot holds three seconds longer than it should." },
];

export default {
	numberedMoments: () => (
		<div mix={css({ display: "grid", gap: "1rem", maxInlineSize: "36rem" })}>
			<TimecodeStrip duration={6720} aria-label="Moments to catch">
				{MOMENTS.map((moment, index) => (
					<TimecodeStrip.Mark key={moment.at} at={moment.at} href={`#moment-${index + 1}`}>
						{index + 1}
					</TimecodeStrip.Mark>
				))}
			</TimecodeStrip>
			<ol
				mix={css({
					margin: 0,
					listStyle: "decimal",
					paddingInlineStart: "1.25rem",
					display: "grid",
					gap: "0.5rem",
				})}
			>
				{MOMENTS.map((moment, index) => (
					<li key={moment.at} id={`moment-${index + 1}`}>
						<code mix={css({ color: "var(--ui-brand-fg)" })}>{formatVideoTime(moment.at)}</code>{" "}
						{moment.note}
					</li>
				))}
			</ol>
		</div>
	),
	plain: () => (
		<div mix={css({ maxInlineSize: "36rem" })}>
			<TimecodeStrip duration={2460} variant="plain" aria-label="Chapters">
				<TimecodeStrip.Mark at={90} href="#intro">
					A
				</TimecodeStrip.Mark>
				<TimecodeStrip.Mark at={540} href="#tuning">
					B
				</TimecodeStrip.Mark>
				<TimecodeStrip.Mark at={1500} href="#letters">
					C
				</TimecodeStrip.Mark>
			</TimecodeStrip>
		</div>
	),
} satisfies Stories;
