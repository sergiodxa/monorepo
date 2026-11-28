/**
 * Live preview for `PostEntry`: a featured essay on its tinted surface, a bookmark in the
 * `margin` layout with its kind in the gutter and its host beside the title, and two `row`
 * entries reading like an index with a date column, each layout following its own column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { HeadingScope } from "@sdxc/ui";
import { LinkHost } from "@sdxc/ui/blog/link-host";
import { PostEntry } from "@sdxc/ui/blog/post-entry";
import { TagList } from "@sdxc/ui/blog/tag-list";

/** The source the page shows, matching the markup below. */
const CODE = `import { LinkHost, PostEntry, TagList } from "@sdxc/ui/blog";

<PostEntry featured>
	<PostEntry.Kind>
		<PostEntry.KindLink href="/?type=essays">Essay</PostEntry.KindLink>
	</PostEntry.Kind>
	<PostEntry.Title>
		<PostEntry.TitleLink href="/essays/slow-web">Notes toward a slower web</PostEntry.TitleLink>
	</PostEntry.Title>
	<PostEntry.Lead>What a page owes the reader who stays on it longer than a minute.</PostEntry.Lead>
	<PostEntry.Meta>
		<time datetime="2026-11-12">Nov 12, 2026</time>
		<span>12 min read</span>
	</PostEntry.Meta>
</PostEntry>

<PostEntry layout="margin">
	<PostEntry.Kind>
		<PostEntry.KindLink href="/?type=links">Link</PostEntry.KindLink>
	</PostEntry.Kind>
	<PostEntry.Title>
		<PostEntry.TitleLink href="https://www.example.com/rfc" rel="noreferrer">
			How caches agree on freshness
		</PostEntry.TitleLink>{" "}
		<LinkHost href="https://www.example.com/rfc" variant="chip" />
	</PostEntry.Title>
	<PostEntry.Lead>The clearest account of revalidation I have read.</PostEntry.Lead>
	<PostEntry.Meta>
		<time datetime="2026-11-08">Nov 8, 2026</time>
		<TagList>
			<TagList.Tag href="/tags/http">http</TagList.Tag>
		</TagList>
	</PostEntry.Meta>
</PostEntry>

<PostEntry layout="row">
	<PostEntry.Date date="2026-11-03" format={{ month: "short", day: "numeric" }} />
	<PostEntry.Kind>Note</PostEntry.Kind>
	<PostEntry.Title>
		<PostEntry.TitleLink href="/notes/cache-keys">Cache keys are an API</PostEntry.TitleLink>
	</PostEntry.Title>
	<PostEntry.Meta>
		<span>2 min</span>
	</PostEntry.Meta>
</PostEntry>
<PostEntry layout="row">
	<PostEntry.Date date="2026-10-29" format={{ month: "short", day: "numeric" }} />
	<PostEntry.Kind>Term</PostEntry.Kind>
	<PostEntry.Title>
		<PostEntry.TitleLink href="/glossary/swr">Stale-while-revalidate</PostEntry.TitleLink>
	</PostEntry.Title>
	<PostEntry.Meta>
		<span>Definition</span>
	</PostEntry.Meta>
</PostEntry>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<HeadingScope
			level={3}
			mix={[
				raw({
					display: "flex",
					flexDirection: "column",
					gap: "2rem",
					inlineSize: "100%",
					maxInlineSize: "44rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			<PostEntry featured>
				<PostEntry.Kind>
					<PostEntry.KindLink href="#">Essay</PostEntry.KindLink>
				</PostEntry.Kind>
				<PostEntry.Title>
					<PostEntry.TitleLink href="#">Notes toward a slower web</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Lead>
					What a page owes the reader who stays on it longer than a minute.
				</PostEntry.Lead>
				<PostEntry.Meta>
					<time datetime="2026-11-12">Nov 12, 2026</time>
					<span>12 min read</span>
				</PostEntry.Meta>
			</PostEntry>
			<PostEntry layout="margin">
				<PostEntry.Kind>
					<PostEntry.KindLink href="#">Link</PostEntry.KindLink>
				</PostEntry.Kind>
				<PostEntry.Title>
					<PostEntry.TitleLink href="https://www.example.com/rfc" rel="noreferrer">
						How caches agree on freshness
					</PostEntry.TitleLink>{" "}
					<LinkHost href="https://www.example.com/rfc" variant="chip" />
				</PostEntry.Title>
				<PostEntry.Lead>The clearest account of revalidation I have read.</PostEntry.Lead>
				<PostEntry.Meta>
					<time datetime="2026-11-08">Nov 8, 2026</time>
					<TagList>
						<TagList.Tag href="#">http</TagList.Tag>
					</TagList>
				</PostEntry.Meta>
			</PostEntry>
			<div>
				<PostEntry layout="row">
					<PostEntry.Date date="2026-11-03" format={{ month: "short", day: "numeric" }} />
					<PostEntry.Kind>Note</PostEntry.Kind>
					<PostEntry.Title>
						<PostEntry.TitleLink href="#">Cache keys are an API</PostEntry.TitleLink>
					</PostEntry.Title>
					<PostEntry.Meta>
						<span>2 min</span>
					</PostEntry.Meta>
				</PostEntry>
				<PostEntry layout="row">
					<PostEntry.Date date="2026-10-29" format={{ month: "short", day: "numeric" }} />
					<PostEntry.Kind>Term</PostEntry.Kind>
					<PostEntry.Title>
						<PostEntry.TitleLink href="#">Stale-while-revalidate</PostEntry.TitleLink>
					</PostEntry.Title>
					<PostEntry.Meta>
						<span>Definition</span>
					</PostEntry.Meta>
				</PostEntry>
			</div>
		</HeadingScope>
	),
};
