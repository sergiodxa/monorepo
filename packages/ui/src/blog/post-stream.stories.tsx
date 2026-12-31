/**
 * A blog's posts under the month they went out in, whose heading stays while its month scrolls by,
 * and a short stream without sections.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { HeadingScope } from "../components/heading-scope.js";

import { PostEntry } from "./post-entry.js";
import { PostStream } from "./post-stream.js";

/** A post as the stream shows it. */
interface Post {
	kind: string;
	title: string;
	href: string;
	lead: string;
}

/** Two months of posts, enough to scroll past the first heading. */
const MONTHS: { id: string; label: string; posts: Post[] }[] = [
	{
		id: "2026-11",
		label: "November 2026",
		posts: [
			{
				kind: "Essay",
				title: "Notes toward a slower web",
				href: "/essays/slow-web",
				lead: "What a page owes a reader.",
			},
			{
				kind: "Note",
				title: "Cache keys are an API",
				href: "/notes/cache-keys",
				lead: "A key's shape outlives its code.",
			},
			{
				kind: "Link",
				title: "How caches agree",
				href: "/links/caches",
				lead: "Revalidation, explained well.",
			},
		],
	},
	{
		id: "2026-10",
		label: "October 2026",
		posts: [
			{
				kind: "Tutorial",
				title: "A queue in one table",
				href: "/tutorials/queue",
				lead: "Three states and a lock.",
			},
			{
				kind: "Note",
				title: "Retry with jitter",
				href: "/notes/jitter",
				lead: "Why the herd stampedes.",
			},
			{
				kind: "Term",
				title: "Idempotency key",
				href: "/glossary/idempotency-key",
				lead: "One request, applied once.",
			},
		],
	},
];

/** One post of the stream. */
function StreamEntry(handle: Handle<{ post: Post }>) {
	return () => {
		let { post } = handle.props;
		return (
			<PostEntry layout="margin">
				<PostEntry.Kind>{post.kind}</PostEntry.Kind>
				<PostEntry.Title>
					<PostEntry.TitleLink href={post.href}>{post.title}</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Lead>{post.lead}</PostEntry.Lead>
			</PostEntry>
		);
	};
}

export default {
	byMonth: () => (
		<div mix={[is("full"), maxIs("40rem")]}>
			<HeadingScope level={2}>
				<PostStream>
					{MONTHS.map((month) => (
						<PostStream.Section key={month.id} id={month.id}>
							<PostStream.Heading>{month.label}</PostStream.Heading>
							{month.posts.map((post) => (
								<StreamEntry key={post.href} post={post} />
							))}
						</PostStream.Section>
					))}
				</PostStream>
			</HeadingScope>
		</div>
	),
	withoutSections: () => (
		<div mix={[is("full"), maxIs("40rem")]}>
			<HeadingScope level={2}>
				<PostStream>
					{MONTHS.slice(0, 1).flatMap((month) =>
						month.posts.map((post) => <StreamEntry key={post.href} post={post} />),
					)}
				</PostStream>
			</HeadingScope>
		</div>
	),
} satisfies Stories;
