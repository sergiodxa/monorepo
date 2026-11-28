/**
 * Live preview for `PostByline`: an essay's author with initials standing in for a photo and
 * a link to their page, the publish and update days, and the reading time; then the facts
 * alone with a word before the date and a badge, as a byline under a list entry reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Badge } from "@sdxc/ui";
import { PostByline } from "@sdxc/ui/blog/post-byline";

/** The source the page shows, matching the markup below. */
const CODE = `import { Badge } from "@sdxc/ui";
import { PostByline } from "@sdxc/ui/blog";

<PostByline>
	<PostByline.Portrait initials="AP" />
	<PostByline.Author href="/about">Ada Park</PostByline.Author>
	<PostByline.Facts>
		<PostByline.Date date="2026-11-12" />
		<PostByline.Updated date="2026-11-20" />
		<PostByline.Minutes minutes={8} />
	</PostByline.Facts>
</PostByline>

<PostByline dateStyle="long">
	<PostByline.Facts>
		<PostByline.Date date="2026-10-03">Published</PostByline.Date>
		<PostByline.Minutes minutes={3} />
		<PostByline.Fact>
			<Badge>Evergreen</Badge>
		</PostByline.Fact>
	</PostByline.Facts>
</PostByline>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "flex",
					flexDirection: "column",
					gap: "1.5rem",
					inlineSize: "100%",
					maxInlineSize: "30rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			<PostByline>
				<PostByline.Portrait initials="AP" />
				<PostByline.Author href="#">Ada Park</PostByline.Author>
				<PostByline.Facts>
					<PostByline.Date date="2026-11-12" />
					<PostByline.Updated date="2026-11-20" />
					<PostByline.Minutes minutes={8} />
				</PostByline.Facts>
			</PostByline>
			<PostByline dateStyle="long">
				<PostByline.Facts>
					<PostByline.Date date="2026-10-03">Published</PostByline.Date>
					<PostByline.Minutes minutes={3} />
					<PostByline.Fact>
						<Badge>Evergreen</Badge>
					</PostByline.Fact>
				</PostByline.Facts>
			</PostByline>
		</div>
	),
};
