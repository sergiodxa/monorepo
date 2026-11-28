/**
 * Live preview for `PostStream`: posts ruled into two months inside a short scrolling frame,
 * so each month's heading can be seen sticking to the top while its entries scroll under it
 * and handing over to the next month's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { HeadingScope } from "@sdxc/ui";
import { PostEntry } from "@sdxc/ui/blog/post-entry";
import { PostStream } from "@sdxc/ui/blog/post-stream";

/** The source the page shows, matching the markup below. */
const CODE = `import { PostEntry, PostStream } from "@sdxc/ui/blog";

<HeadingScope level={2}>
	<PostStream>
		{months.map((month) => (
			<PostStream.Section id={month.id}>
				<PostStream.Heading>{month.label}</PostStream.Heading>
				{month.posts.map((post) => (
					<PostEntry layout="margin">
						<PostEntry.Kind>{post.kind}</PostEntry.Kind>
						<PostEntry.Title>
							<PostEntry.TitleLink href={post.href}>{post.title}</PostEntry.TitleLink>
						</PostEntry.Title>
						<PostEntry.Lead>{post.lead}</PostEntry.Lead>
					</PostEntry>
				))}
			</PostStream.Section>
		))}
	</PostStream>
</HeadingScope>`;

/** Two months of posts, enough to scroll the frame past the first heading. */
const MONTHS = [
	{
		id: "preview-2026-11",
		label: "November 2026",
		posts: [
			{ kind: "Essay", title: "Notes toward a slower web", lead: "What a page owes a reader." },
			{ kind: "Note", title: "Cache keys are an API", lead: "A key's shape outlives its code." },
			{ kind: "Link", title: "How caches agree", lead: "Revalidation, explained well." },
		],
	},
	{
		id: "preview-2026-10",
		label: "October 2026",
		posts: [
			{ kind: "Tutorial", title: "A queue in one table", lead: "Three states and a lock." },
			{ kind: "Note", title: "Retry with jitter", lead: "Why the herd stampedes." },
			{ kind: "Term", title: "Idempotency key", lead: "One request, applied once." },
		],
	},
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					inlineSize: "100%",
					maxInlineSize: "40rem",
					blockSize: "22rem",
					overflowY: "auto",
					paddingInline: "1rem",
				}),
			]}
		>
			<HeadingScope level={2}>
				<PostStream>
					{MONTHS.map((month) => (
						<PostStream.Section id={month.id}>
							<PostStream.Heading>{month.label}</PostStream.Heading>
							{month.posts.map((post) => (
								<PostEntry layout="margin">
									<PostEntry.Kind>{post.kind}</PostEntry.Kind>
									<PostEntry.Title>
										<PostEntry.TitleLink href="#">{post.title}</PostEntry.TitleLink>
									</PostEntry.Title>
									<PostEntry.Lead>{post.lead}</PostEntry.Lead>
								</PostEntry>
							))}
						</PostStream.Section>
					))}
				</PostStream>
			</HeadingScope>
		</div>
	),
};
