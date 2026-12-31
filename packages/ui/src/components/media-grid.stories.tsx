/**
 * A profile's posts as a grid of tiles, with a tall video among the photos and the likes shown on
 * hover, and the same photos four to a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { FilmIcon, HeartIcon, LayersIcon } from "@sdxc/icons";

import { storyPhoto } from "../test/story-page.js";

import { MediaGrid } from "./media-grid.js";

/** The posts, each with its picture and, when it is more than one photo, what marks its corner. */
const POSTS = [
	{ hue: 40, likes: "3.1K", icon: LayersIcon, video: false },
	{ hue: 220, likes: "18.4K", icon: FilmIcon, video: true },
	{ hue: 140, likes: "812", icon: null, video: false },
	{ hue: 260, likes: "1.5K", icon: LayersIcon, video: false },
	{ hue: 70, likes: "2.0K", icon: null, video: false },
	{ hue: 20, likes: "640", icon: null, video: false },
	{ hue: 180, likes: "95", icon: null, video: false },
	{ hue: 320, likes: "1.1K", icon: null, video: false },
];

export default {
	profile: () => (
		<div mix={css({ maxInlineSize: "28rem" })}>
			<MediaGrid aria-label="Posts">
				{POSTS.map((post, index) => (
					<MediaGrid.Item
						key={post.hue}
						href={`#post-${index + 1}`}
						label={`Post ${index + 1}`}
						tall={post.video}
					>
						<MediaGrid.Picture>
							<img src={storyPhoto(post.hue, 600, post.video ? 1200 : 600)} alt="" />
						</MediaGrid.Picture>
						{post.icon ? (
							<MediaGrid.Badge>
								<post.icon />
							</MediaGrid.Badge>
						) : null}
						<MediaGrid.Overlay>
							<span mix={css({ display: "inline-flex", alignItems: "center", gap: "0.375rem" })}>
								<HeartIcon size={16} fill="currentColor" strokeWidth={0} /> {post.likes}
							</span>
						</MediaGrid.Overlay>
					</MediaGrid.Item>
				))}
			</MediaGrid>
		</div>
	),
	fourColumns: () => (
		<div mix={css({ maxInlineSize: "40rem" })}>
			<MediaGrid aria-label="Album" columns={4} mix={css({ "--ui-media-grid-gap": "0.5rem" })}>
				{POSTS.map((post, index) => (
					<MediaGrid.Item key={post.hue} href={`#photo-${index + 1}`} label={`Photo ${index + 1}`}>
						<MediaGrid.Picture>
							<img src={storyPhoto(post.hue, 600, 600)} alt="" />
						</MediaGrid.Picture>
					</MediaGrid.Item>
				))}
			</MediaGrid>
		</div>
	),
} satisfies Stories;
