/**
 * Who wrote a post and when, with a portrait, with a picture, and as dates and facts alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Badge } from "../components/badge.js";
import { storyPhoto } from "../test/story-page.js";

import { PostByline } from "./post-byline.js";

export default {
	author: () => (
		<PostByline>
			<PostByline.Portrait initials="AP" />
			<PostByline.Author href="/about">Ada Park</PostByline.Author>
			<PostByline.Facts>
				<PostByline.Date date="2026-11-12" />
				<PostByline.Updated date="2026-11-20" />
				<PostByline.Minutes minutes={8} />
			</PostByline.Facts>
		</PostByline>
	),
	authorPicture: () => (
		<PostByline>
			<PostByline.Portrait image={storyPhoto(20, 400, 400)} initials="JL" />
			<PostByline.Author>Jun Larsen</PostByline.Author>
			<PostByline.Facts>
				<PostByline.Date date="2026-11-04" />
				<PostByline.Minutes minutes={1} />
			</PostByline.Facts>
		</PostByline>
	),
	factsOnly: () => (
		<PostByline dateStyle="long">
			<PostByline.Facts>
				<PostByline.Date date="2026-10-03">Published</PostByline.Date>
				<PostByline.Minutes minutes={3} />
				<PostByline.Fact>
					<Badge>Evergreen</Badge>
				</PostByline.Fact>
			</PostByline.Facts>
		</PostByline>
	),
} satisfies Stories;
