/**
 * A reader's place in a serial as a row of bars: on the first chapter, four chapters in with the
 * last still to come, and at the end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { ProgressTrack } from "./progress-track.js";

/** The serial's chapters in reading order; the last has no page yet. */
const CHAPTERS = [
	"Candlemas",
	"The Ferryman’s Count",
	"What the River Kept",
	"The Sluice",
	"Lantern Night",
	"The Drowned Bell",
	"High Water",
];

/** The track with the reader on `chapter`, counted from 1; the last has no page while `ongoing`. */
function Place(handle: Handle<{ chapter: number; ongoing?: boolean }>) {
	return () => {
		let { chapter, ongoing = false } = handle.props;
		return (
			<ProgressTrack aria-label="Your place in the story" mix={css({ maxInlineSize: "28rem" })}>
				<ProgressTrack.Caption>
					{chapter} of {CHAPTERS.length} chapters, in reading order
				</ProgressTrack.Caption>
				<ProgressTrack.Steps>
					{CHAPTERS.map((title, index) => (
						<ProgressTrack.Step
							key={title}
							href={ongoing && index === CHAPTERS.length - 1 ? undefined : `/chapters/${index + 1}`}
							current={index === chapter - 1}
							title={title}
						>
							{title}
						</ProgressTrack.Step>
					))}
				</ProgressTrack.Steps>
			</ProgressTrack>
		);
	};
}

export default {
	partWay: () => <Place chapter={4} ongoing />,
	firstChapter: () => <Place chapter={1} ongoing />,
	finished: () => <Place chapter={7} />,
} satisfies Stories;
