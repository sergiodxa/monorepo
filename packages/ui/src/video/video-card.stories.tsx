/**
 * Titles as cards: one part watched, one with a badge and one with a long name, then the same
 * titles as posters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { storyPhoto } from "../test/story-page.js";

import { VideoCard } from "./video-card.js";

export default {
	wide: () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 14rem), 1fr))",
				gap: "1.25rem",
				maxInlineSize: "52rem",
			})}
		>
			<VideoCard href="#tidewater" progress={0.42} progressLabel="42% watched">
				<VideoCard.Art>
					<img src={storyPhoto(210, 640, 360)} alt="" />
				</VideoCard.Art>
				<VideoCard.Title>Tidewater</VideoCard.Title>
				<VideoCard.Meta>S2:E3 · Lee Shore</VideoCard.Meta>
			</VideoCard>
			<VideoCard href="#signal-fire">
				<VideoCard.Art>
					<img src={storyPhoto(20, 640, 360)} alt="" />
					<VideoCard.Badge>New</VideoCard.Badge>
					<VideoCard.Badge placement="bottom">1:28:04</VideoCard.Badge>
				</VideoCard.Art>
				<VideoCard.Title>Signal Fire</VideoCard.Title>
				<VideoCard.Meta>2026 · Science fiction</VideoCard.Meta>
			</VideoCard>
			<VideoCard href="#low-country">
				<VideoCard.Art>
					<img src={storyPhoto(45, 640, 360)} alt="" />
				</VideoCard.Art>
				<VideoCard.Title>
					Low Country: a Year Among the People Who Keep the Sea Behind the Dikes
				</VideoCard.Title>
				<VideoCard.Meta>2025 · Documentary · 1h 28m</VideoCard.Meta>
			</VideoCard>
		</div>
	),
	posters: () => (
		<div mix={css({ display: "flex", gap: "1rem" })}>
			<VideoCard shape="poster" href="#signal-fire" mix={css({ inlineSize: "9rem" })}>
				<VideoCard.Art>
					<img src={storyPhoto(20, 400, 600)} alt="" />
					<VideoCard.Badge>New</VideoCard.Badge>
				</VideoCard.Art>
				<VideoCard.Title>Signal Fire</VideoCard.Title>
				<VideoCard.Meta>2026 · Science fiction</VideoCard.Meta>
			</VideoCard>
			<VideoCard
				shape="poster"
				href="#moss-and-stone"
				progress={0.7}
				progressLabel="70% watched"
				mix={css({ inlineSize: "9rem" })}
			>
				<VideoCard.Art>
					<img src={storyPhoto(140, 400, 600)} alt="" />
				</VideoCard.Art>
				<VideoCard.Title>Moss & Stone</VideoCard.Title>
				<VideoCard.Meta>S1:E2 · Understorey</VideoCard.Meta>
			</VideoCard>
		</div>
	),
} satisfies Stories;
