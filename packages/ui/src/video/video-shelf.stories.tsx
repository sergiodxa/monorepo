/**
 * A row of titles to scroll through with arrows that show on hover, under its name and a link to
 * the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { storyPhoto } from "../test/story-page.js";

import { VideoCard } from "./video-card.js";
import { VideoShelf } from "./video-shelf.js";

/** The titles on the shelf: the episode the viewer is on, the share watched and a hue. */
const TITLES = [
	{ name: "Tidewater", episode: "S2:E3 · Lee Shore", watched: 0.42, hue: 215 },
	{ name: "Halcyon Station", episode: "S1:E5 · Signal", watched: 0.18, hue: 290 },
	{ name: "The Quiet Hours", episode: "1h 44m", watched: 0.71, hue: 250 },
	{ name: "Kitchen Table", episode: "S1:E4 · Housewarming", watched: 0.55, hue: 45 },
	{ name: "Moss & Stone", episode: "S1:E2 · Understorey", watched: 0.3, hue: 140 },
	{ name: "Ember Line", episode: "S1:E2 · Couchette 9", watched: 0.64, hue: 15 },
	{ name: "Low Country", episode: "1h 28m", watched: 0.1, hue: 60 },
	{ name: "Signal Fire", episode: "S1:E1 · Pilot", watched: 0.9, hue: 340 },
];

export default {
	continueWatching: () => (
		<div mix={css({ "--ui-video-shelf-inset": "0px" })}>
			<VideoShelf
				id="continue-watching"
				labels={{ previous: "Previous titles", next: "More titles" }}
			>
				<VideoShelf.Title>Continue watching</VideoShelf.Title>
				<VideoShelf.Action>
					<a href="#my-list">See all</a>
				</VideoShelf.Action>
				<VideoShelf.Scroller>
					{TITLES.map((title) => (
						<VideoShelf.Item key={title.name}>
							<VideoCard
								href={`#${title.name.toLowerCase().replaceAll(" ", "-")}`}
								progress={title.watched}
								progressLabel={`${Math.round(title.watched * 100)}% watched`}
							>
								<VideoCard.Art>
									<img src={storyPhoto(title.hue, 640, 360)} alt="" />
								</VideoCard.Art>
								<VideoCard.Title>{title.name}</VideoCard.Title>
								<VideoCard.Meta>{title.episode}</VideoCard.Meta>
							</VideoCard>
						</VideoShelf.Item>
					))}
				</VideoShelf.Scroller>
			</VideoShelf>
		</div>
	),
} satisfies Stories;
