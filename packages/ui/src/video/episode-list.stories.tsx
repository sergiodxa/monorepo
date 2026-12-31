/**
 * A season's episodes: one watched, one half way and playing now, and one still to start.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { storyPhoto } from "../test/story-page.js";

import { EpisodeList } from "./episode-list.js";

/** The season's episodes. */
const EPISODES = [
	{
		title: "Last Ferry",
		minutes: 52,
		synopsis:
			"The year's final crossing docks one passenger short, and Wren signs the manifest anyway.",
		progress: 1,
		hue: 215,
	},
	{
		title: "Slack Water",
		minutes: 47,
		synopsis: "A diver finds a car where the old pier used to stand.",
		progress: 0.35,
		hue: 190,
	},
	{
		title: "The Breakwater",
		minutes: 49,
		synopsis: "Wren's brother returns for the winter with a story that doesn't hold.",
		progress: undefined,
		hue: 30,
	},
];

export default {
	season: () => (
		<EpisodeList aria-label="Tidewater, season 1" mix={css({ maxInlineSize: "52rem" })}>
			{EPISODES.map((episode, index) => (
				<EpisodeList.Item
					key={episode.title}
					href={`#episode-${index + 1}`}
					number={index + 1}
					progress={episode.progress}
					progressLabel={episode.progress === 1 ? "Watched" : "35% watched"}
					current={index === 1}
				>
					<EpisodeList.Still>
						<img src={storyPhoto(episode.hue, 640, 360)} alt="" />
					</EpisodeList.Still>
					<EpisodeList.Title>{episode.title}</EpisodeList.Title>
					<EpisodeList.Duration>{`${episode.minutes}m`}</EpisodeList.Duration>
					<EpisodeList.Synopsis>{episode.synopsis}</EpisodeList.Synopsis>
				</EpisodeList.Item>
			))}
		</EpisodeList>
	),
} satisfies Stories;
