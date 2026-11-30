/**
 * Live preview for `TimecodeStrip`: a film's 1 hour 52 minute runtime on sprocketed film with
 * four annotated moments, each mark a link to its note in the list under it, and a podcast's
 * shorter episode on the plain track.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { formatVideoTime, TimecodeStrip } from "@sdxc/ui/video";

/** The source the page shows, matching the markup below. */
const CODE = `import { TimecodeStrip } from "@sdxc/ui/video";

<TimecodeStrip duration={6720} aria-label="Moments to catch">
	{moments.map((moment, index) => (
		<TimecodeStrip.Mark key={moment.at} at={moment.at} href={\`#moment-\${index + 1}\`}>
			{index + 1}
		</TimecodeStrip.Mark>
	))}
</TimecodeStrip>

<TimecodeStrip duration={2460} variant="plain" aria-label="Chapters">
	<TimecodeStrip.Mark at={90} href="#intro">A</TimecodeStrip.Mark>
	<TimecodeStrip.Mark at={540} href="#tuning">B</TimecodeStrip.Mark>
</TimecodeStrip>`;

/** The film's annotated moments, in seconds, with their notes. */
const MOMENTS = [
	{ at: 760, note: "The tram bell on the downbeat, before anyone speaks." },
	{ at: 2410, note: "The long take up the hill; count the windows." },
	{ at: 4185, note: "She tunes the piano a quarter-tone flat, on purpose." },
	{ at: 6120, note: "The last shot holds three seconds longer than it should." },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ display: "grid", gap: "2.5rem", inlineSize: "min(100%, 36rem)" })]}>
			<div mix={[raw({ display: "grid", gap: "1rem" })]}>
				<TimecodeStrip duration={6720} aria-label="Moments to catch">
					{MOMENTS.map((moment, index) => (
						<TimecodeStrip.Mark at={moment.at} href={`#moment-${index + 1}`}>
							{index + 1}
						</TimecodeStrip.Mark>
					))}
				</TimecodeStrip>
				<ol
					mix={[
						raw({ margin: "0", paddingInlineStart: "1.25rem", display: "grid", gap: "0.5rem" }),
					]}
				>
					{MOMENTS.map((moment, index) => (
						<li id={`moment-${index + 1}`} mix={[raw({ color: "var(--ui-neutral-fg)" })]}>
							<code mix={[raw({ color: "var(--ui-brand-fg)" })]}>{formatVideoTime(moment.at)}</code>{" "}
							{moment.note}
						</li>
					))}
				</ol>
			</div>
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
};
