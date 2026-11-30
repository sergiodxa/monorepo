/**
 * Live preview for `CommentThread`: two readers' comments on a post about sourdough, one
 * answered by the post's author in a reply marked as theirs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { Avatar } from "@sdxc/ui";
import { CommentThread } from "@sdxc/ui/blog/comment-thread";

/** The source the page shows, matching the markup below. */
const CODE = `<CommentThread aria-label="Comments">
	<CommentThread.Comment id="comment-1">
		<CommentThread.Header>
			<Avatar size="sm"><Avatar.Fallback>MO</Avatar.Fallback></Avatar>
			<CommentThread.Author href="https://example.com">Mina Okafor</CommentThread.Author>
			<CommentThread.Permalink href="#comment-1">
				<CommentThread.Date dateTime="2026-11-04T10:05">November 4, 2026 at 10:05</CommentThread.Date>
			</CommentThread.Permalink>
		</CommentThread.Header>
		<CommentThread.Body>
			<p>Does the overnight proof work in a cold kitchen too?</p>
		</CommentThread.Body>
		<CommentThread.Footer><a href="#reply-1">Reply</a></CommentThread.Footer>
		<CommentThread.Replies>
			<CommentThread.Comment id="comment-2" byAuthor>
				…
			</CommentThread.Comment>
		</CommentThread.Replies>
	</CommentThread.Comment>
</CommentThread>`;

/** One comment as the preview draws it. */
interface Entry {
	id: string;
	initials: string;
	name: string;
	href?: string;
	dateTime: string;
	date: string;
	paragraphs: string[];
	byAuthor?: boolean;
	replies?: Entry[];
}

/** The thread: a question answered by the author, and a second reader's note. */
const THREAD: Entry[] = [
	{
		id: "comment-1",
		initials: "MO",
		name: "Mina Okafor",
		href: "https://example.com",
		dateTime: "2026-11-04T10:05",
		date: "November 4, 2026 at 10:05",
		paragraphs: ["Does the overnight proof work in a cold kitchen too? Mine sits around 16°C."],
		replies: [
			{
				id: "comment-2",
				initials: "JL",
				name: "Jun Larsen",
				dateTime: "2026-11-04T12:40",
				date: "November 4, 2026 at 12:40",
				byAuthor: true,
				paragraphs: [
					"It does, it just takes longer. Give it fourteen hours instead of ten.",
					"Poke test still decides: it should spring back slowly.",
				],
			},
		],
	},
	{
		id: "comment-3",
		initials: "RA",
		name: "Rosa Amat",
		dateTime: "2026-11-05T08:15",
		date: "November 5, 2026 at 08:15",
		paragraphs: ["Tried it with rye in the starter. Darker crust, same open crumb."],
	},
];

/** What {@link EntryComment} draws. */
interface EntryCommentProps {
	entry: Entry;
}

/**
 * Draws one entry and its replies.
 *
 * @param handle Runtime handle carrying the entry.
 * @returns The render function producing the comment.
 */
function EntryComment(handle: Handle<EntryCommentProps>) {
	return () => {
		let { entry } = handle.props;
		return (
			<CommentThread.Comment id={entry.id} byAuthor={entry.byAuthor}>
				<CommentThread.Header>
					<Avatar size="sm">
						<Avatar.Fallback>{entry.initials}</Avatar.Fallback>
					</Avatar>
					<CommentThread.Author href={entry.href}>{entry.name}</CommentThread.Author>
					<CommentThread.Permalink href={`#${entry.id}`}>
						<CommentThread.Date dateTime={entry.dateTime}>{entry.date}</CommentThread.Date>
					</CommentThread.Permalink>
				</CommentThread.Header>
				<CommentThread.Body>
					{entry.paragraphs.map((paragraph) => (
						<p>{paragraph}</p>
					))}
				</CommentThread.Body>
				<CommentThread.Footer>
					<a href={`#reply-${entry.id}`}>Reply</a>
				</CommentThread.Footer>
				{entry.replies === undefined ? null : (
					<CommentThread.Replies>
						{entry.replies.map((reply) => (
							<EntryComment entry={reply} />
						))}
					</CommentThread.Replies>
				)}
			</CommentThread.Comment>
		);
	};
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<CommentThread
			aria-label="Comments"
			mix={[raw({ inlineSize: "100%", maxInlineSize: "34rem", paddingBlock: "1.5rem" })]}
		>
			{THREAD.map((entry) => (
				<EntryComment entry={entry} />
			))}
		</CommentThread>
	),
};
