/**
 * Live preview for `PostByline`: an essay's author with initials standing in for a photo and
 * a link to their page, the publish and update days, and the reading time; then the same facts
 * without an author and with a word before the date, as a byline under a list entry reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { PostByline } from "@sdxc/ui/blog/post-byline";

/** The source the page shows, matching the markup below. */
const CODE = `import { PostByline } from "@sdxc/ui/blog";

<PostByline
	author={{ name: "Ada Park", initials: "AP", href: "/about" }}
	date="2026-11-12"
	updated="2026-11-20"
	minutes={8}
/>
<PostByline date="2026-10-03" dateLabel="Published" minutes={3} dateStyle="long" />`;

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
			<PostByline
				author={{ name: "Ada Park", initials: "AP", href: "#" }}
				date="2026-11-12"
				updated="2026-11-20"
				minutes={8}
			/>
			<PostByline date="2026-10-03" dateLabel="Published" minutes={3} dateStyle="long" />
		</div>
	),
};
