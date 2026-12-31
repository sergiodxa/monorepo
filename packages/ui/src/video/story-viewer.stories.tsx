/**
 * Two people's stories over the whole window, with a field to answer at the foot, and the same
 * stories in a phone-sized box.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { StoryPage, storyPhoto } from "../test/story-page.js";

import { StoryRing } from "./story-ring.js";
import { StoryViewer } from "./story-viewer.js";

/** One person, with the hue of each picture in their story. */
interface Person {
	handle: string;
	hues: number[];
}

/** The people whose stories play, in order. */
const PEOPLE: Person[] = [
	{ handle: "mara.quint", hues: [20, 45, 350] },
	{ handle: "teo.lind", hues: [215, 190] },
];

/** Where the viewer leaves to. */
const CLOSE_HREF = "#stories";

/** Seconds each picture stays on screen. */
const SEGMENT_SECONDS = 6;

/** The address of one picture. */
function segmentHref(person: Person, index: number): string {
	return `#${person.handle}-${index + 1}`;
}

/** The viewer over both people, opening on the first one. */
function TwoStories() {
	return () => (
		<StoryViewer label="Stories" closeHref={CLOSE_HREF} labels={{ close: "Close", pause: "Pause" }}>
			{PEOPLE.map((person, position) => {
				let before = PEOPLE[position - 1];
				return (
					<StoryViewer.Group
						key={person.handle}
						label={`${person.handle}'s story`}
						durations={person.hues.map(() => SEGMENT_SECONDS)}
						current={0}
						active={position === 0}
						previousHref={before ? segmentHref(before, before.hues.length - 1) : CLOSE_HREF}
						nextHref={segmentHref(person, 1)}
						labels={{ previous: "Previous", next: "Next" }}
					>
						<StoryViewer.Header>
							<div mix={css({ display: "flex", alignItems: "center", gap: "0.5rem" })}>
								<StoryRing seen size={2}>
									<img src={storyPhoto(person.hues[0] ?? 0, 100, 100)} alt="" />
								</StoryRing>
								<p mix={css({ margin: 0, fontSize: "0.875rem", fontWeight: 650 })}>
									{person.handle}
								</p>
							</div>
						</StoryViewer.Header>
						{person.hues.map((hue, index) => (
							<StoryViewer.Segment
								key={hue}
								href={segmentHref(person, index)}
								current={index === 0}
							>
								<img src={storyPhoto(hue, 720, 1280)} alt="" mix={css({ objectFit: "cover" })} />
							</StoryViewer.Segment>
						))}
						<StoryViewer.Footer>
							<input
								type="text"
								aria-label={`Reply to ${person.handle}`}
								placeholder={`Reply to ${person.handle}…`}
								mix={css({
									boxSizing: "border-box",
									inlineSize: "100%",
									blockSize: "2.75rem",
									paddingInline: "1rem",
									border: "1px solid rgb(255 255 255 / 0.5)",
									borderRadius: "999px",
									background: "transparent",
									color: "white",
									font: "inherit",
									"&::placeholder": { color: "rgb(255 255 255 / 0.85)" },
								})}
							/>
						</StoryViewer.Footer>
					</StoryViewer.Group>
				);
			})}
		</StoryViewer>
	);
}

export default {
	fullWindow: () => (
		<StoryPage>
			<div mix={css({ minBlockSize: "100dvh" })}>
				<TwoStories />
			</div>
		</StoryPage>
	),
	boxed: () => (
		<div
			mix={css({
				"--ui-story-viewer-position": "absolute",
				"--ui-story-viewer-height": "30rem",
				"--ui-story-viewer-z": "1",
				position: "relative",
				maxInlineSize: "17rem",
				blockSize: "30rem",
				overflow: "hidden",
				borderRadius: "0.75rem",
			})}
		>
			<TwoStories />
		</div>
	),
} satisfies Stories;
