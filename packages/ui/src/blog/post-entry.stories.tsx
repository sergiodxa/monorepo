/**
 * One post of a list in every layout: pinned, stacked with its body, with its kind in the margin,
 * and as dense rows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { HeadingScope } from "../components/heading-scope.js";

import { LinkHost } from "./link-host.js";
import { PostEntry } from "./post-entry.js";
import { TagList } from "./tag-list.js";

/** The posts of the dense list. */
const ROWS = [
	{
		date: "2026-11-03",
		kind: "Note",
		title: "Cache keys are an API",
		href: "/notes/cache-keys",
		meta: "2 min",
	},
	{
		date: "2026-10-29",
		kind: "Term",
		title: "Stale-while-revalidate",
		href: "/glossary/swr",
		meta: "Definition",
	},
	{
		date: "2026-10-14",
		kind: "Tutorial",
		title: "Move a table to a new shape while the app keeps reading the old one",
		href: "/tutorials/expand-contract",
		meta: "14 min",
	},
];

/** The column a list of posts sits in, whose entries' titles start at the third level. */
function Column(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div mix={[is("full"), maxIs("44rem")]}>
			<HeadingScope level={3}>{handle.props.children}</HeadingScope>
		</div>
	);
}

export default {
	featured: () => (
		<Column>
			<PostEntry featured>
				<PostEntry.Kind>
					<PostEntry.KindLink href="/essays">Essay</PostEntry.KindLink>
				</PostEntry.Kind>
				<PostEntry.Title>
					<PostEntry.TitleLink href="/essays/slow-web">
						Notes toward a slower web
					</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Lead>
					What a page owes the reader who stays on it longer than a minute.
				</PostEntry.Lead>
				<PostEntry.Meta>
					<PostEntry.Date date="2026-11-12" />
					<span>12 min read</span>
				</PostEntry.Meta>
			</PostEntry>
		</Column>
	),
	stacked: () => (
		<Column>
			<PostEntry>
				<PostEntry.Kind>Note</PostEntry.Kind>
				<PostEntry.Title>
					<PostEntry.TitleLink href="/notes/retry-jitter">Retry with jitter</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Body>
					<p>
						A thousand clients that failed together and wait the same second come back together. Add
						a random part to the wait and they arrive spread over it.
					</p>
				</PostEntry.Body>
				<PostEntry.Meta>
					<PostEntry.Date date="2026-10-22" />
					<span>1 min read</span>
				</PostEntry.Meta>
			</PostEntry>
		</Column>
	),
	margin: () => (
		<Column>
			<PostEntry layout="margin">
				<PostEntry.Kind>
					<PostEntry.KindLink href="/links">Link</PostEntry.KindLink>
				</PostEntry.Kind>
				<PostEntry.Title>
					<PostEntry.TitleLink href="https://www.example.com/rfc" rel="noreferrer">
						How caches agree on freshness
					</PostEntry.TitleLink>{" "}
					<LinkHost href="https://www.example.com/rfc" variant="chip" />
				</PostEntry.Title>
				<PostEntry.Lead>The clearest account of revalidation I have read.</PostEntry.Lead>
				<PostEntry.Meta>
					<PostEntry.Date date="2026-11-08" />
					<TagList>
						<TagList.Tag href="/tags/http">http</TagList.Tag>
					</TagList>
				</PostEntry.Meta>
			</PostEntry>
		</Column>
	),
	rows: () => (
		<Column>
			<div mix={vstack({ gap: 3, align: "stretch" })}>
				{ROWS.map((post) => (
					<PostEntry key={post.href} layout="row">
						<PostEntry.Date date={post.date} format={{ month: "short", day: "numeric" }} />
						<PostEntry.Kind>{post.kind}</PostEntry.Kind>
						<PostEntry.Title>
							<PostEntry.TitleLink href={post.href}>{post.title}</PostEntry.TitleLink>
						</PostEntry.Title>
						<PostEntry.Meta>
							<span>{post.meta}</span>
						</PostEntry.Meta>
					</PostEntry>
				))}
			</div>
		</Column>
	),
} satisfies Stories;
