/**
 * The player's frame in a column, holding a still picture in place of the video.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { unsafeHTML } from "@remix-run/component";

import { storyPhoto } from "../test/story-page.js";

import { YouTubeEmbed } from "./youtube-embed.js";

/** What the frame draws: `srcdoc` wins over the player's address, so the story needs no network. */
const STILL = unsafeHTML(
	`<body style="margin:0;height:100vh;background:url('${storyPhoto(210, 1280, 720)}') center/cover">`,
);

export default {
	inColumn: () => (
		<div style={{ maxInlineSize: "36rem" }}>
			<YouTubeEmbed videoId="dQw4w9WgXcQ" title="A walk by the lake" srcdoc={STILL} />
		</div>
	),
} satisfies Stories;
