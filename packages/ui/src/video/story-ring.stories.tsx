/**
 * A tray of people with stories, ringed until every story is seen, and the ring in each size with
 * a gradient of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { storyPhoto } from "../test/story-page.js";

import { StoryRing } from "./story-ring.js";

/** The people in the tray, and whether their story was watched. */
const PEOPLE = [
	{ handle: "mara.quint", hue: 20, seen: false },
	{ handle: "teo.lind", hue: 215, seen: false },
	{ handle: "ines.bakes", hue: 45, seen: false },
	{ handle: "kai.on.rock", hue: 140, seen: true },
];

/** Every size, in rem. */
const SIZES = [2.5, 4, 6];

export default {
	tray: () => (
		<ul mix={css({ display: "flex", gap: "1.25rem", margin: 0, padding: 0, listStyle: "none" })}>
			{PEOPLE.map((person) => (
				<li key={person.handle}>
					<a
						href={`#${person.handle}`}
						mix={css({
							display: "grid",
							justifyItems: "center",
							gap: "0.375rem",
							color: "inherit",
							textDecoration: "none",
							fontSize: "0.75rem",
						})}
					>
						<StoryRing seen={person.seen}>
							<img src={storyPhoto(person.hue, 200, 200)} alt="" />
						</StoryRing>
						{person.handle}
					</a>
				</li>
			))}
		</ul>
	),
	sizes: () => (
		<div
			mix={css({
				"--ui-story-ring": "linear-gradient(45deg, #f59e0b, #ec4899, #8b5cf6)",
				display: "flex",
				alignItems: "center",
				gap: "1.25rem",
			})}
		>
			{SIZES.map((size) => (
				<StoryRing key={size} size={size}>
					<img src={storyPhoto(320, 200, 200)} alt="" />
				</StoryRing>
			))}
		</div>
	),
} satisfies Stories;
