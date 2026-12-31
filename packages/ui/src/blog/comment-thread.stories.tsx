/**
 * A question answered by the post's author beside another reader's note, and a conversation that
 * goes several replies deep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { Avatar } from "../components/avatar.js";

import { CommentThread } from "./comment-thread.js";

/** One comment and the replies under it. */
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

/** A question answered by the author, and a second reader's note. */
const ANSWERED: Entry[] = [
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

/** Two people going back and forth, one reply under the other. */
const DEEP: Entry[] = [
	{
		id: "comment-4",
		initials: "TB",
		name: "Tomás Brandt",
		dateTime: "2026-11-06T09:00",
		date: "November 6, 2026 at 09:00",
		paragraphs: ["My loaves spread sideways as soon as they leave the basket. Too much water?"],
		replies: [
			{
				id: "comment-5",
				initials: "JL",
				name: "Jun Larsen",
				dateTime: "2026-11-06T09:30",
				date: "November 6, 2026 at 09:30",
				byAuthor: true,
				paragraphs: ["Could be. What flour, and how long is the first rise?"],
				replies: [
					{
						id: "comment-6",
						initials: "TB",
						name: "Tomás Brandt",
						dateTime: "2026-11-06T10:10",
						date: "November 6, 2026 at 10:10",
						paragraphs: ["Plain flour, six hours on the counter."],
						replies: [
							{
								id: "comment-7",
								initials: "JL",
								name: "Jun Larsen",
								dateTime: "2026-11-06T10:25",
								date: "November 6, 2026 at 10:25",
								byAuthor: true,
								paragraphs: ["Then it is the flour. Go for bread flour and stop at four hours."],
							},
						],
					},
				],
			},
		],
	},
];

/** One entry with its replies drawn the same way inside it. */
function EntryComment(handle: Handle<{ entry: Entry }>) {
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
						<p key={paragraph}>{paragraph}</p>
					))}
				</CommentThread.Body>
				<CommentThread.Footer>
					<a href={`/comments/${entry.id}/reply`}>Reply</a>
				</CommentThread.Footer>
				{entry.replies ? (
					<CommentThread.Replies>
						{entry.replies.map((reply) => (
							<EntryComment key={reply.id} entry={reply} />
						))}
					</CommentThread.Replies>
				) : null}
			</CommentThread.Comment>
		);
	};
}

/** The comments under a post. */
function Comments(handle: Handle<{ entries: Entry[] }>) {
	return () => (
		<CommentThread aria-label="Comments" mix={[is("full"), maxIs("34rem")]}>
			{handle.props.entries.map((entry) => (
				<EntryComment key={entry.id} entry={entry} />
			))}
		</CommentThread>
	);
}

export default {
	authorAnswers: () => <Comments entries={ANSWERED} />,
	deepReplies: () => <Comments entries={DEEP} />,
} satisfies Stories;
