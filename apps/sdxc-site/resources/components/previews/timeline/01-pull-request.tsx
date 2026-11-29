/**
 * Live example for a pull request's conversation on a `Timeline`: comments are cards with the
 * author's avatar on the rail, a push folds its commits under one stop with each commit's
 * checks, and housekeeping such as a review request stays a single line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { EllipsisIcon, EyeIcon, GitCommitHorizontalIcon } from "@sdxc/icons";
import { hstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { Avatar, Button } from "@sdxc/ui";
import { CheckRunIcon } from "@sdxc/ui/app/check-runs";
import { Timeline } from "@sdxc/ui/timeline";

/** The source the page shows, matching the markup below. */
const CODE = `<Timeline aria-label="Conversation">
	<Timeline.Comment id="issuecomment-1">
		<Timeline.Avatar><Avatar size="sm">…</Avatar></Timeline.Avatar>
		<Timeline.Card>
			<Timeline.Header>
				<Timeline.Line>
					<Timeline.Actor>sergio</Timeline.Actor>
					<Timeline.Description>commented</Timeline.Description>
					<Timeline.Time>2 days ago</Timeline.Time>
				</Timeline.Line>
				<Timeline.Menu>
					<Button variant="ghost" size="sm" aria-label="Comment actions"><EllipsisIcon /></Button>
				</Timeline.Menu>
			</Timeline.Header>
			<Timeline.Body>
				<p>Identifiers that start with a non-ASCII letter fall through to the error token…</p>
			</Timeline.Body>
			<Timeline.Reactions>
				<Button variant="outline" size="sm">👍 3</Button>
			</Timeline.Reactions>
		</Timeline.Card>
	</Timeline.Comment>
	<Timeline.Commits>
		<Timeline.Icon><GitCommitHorizontalIcon /></Timeline.Icon>
		<Timeline.Line>
			<Timeline.Actor>sergio</Timeline.Actor>
			<Timeline.Description>added 2 commits</Timeline.Description>
			<Timeline.Time>2 days ago</Timeline.Time>
		</Timeline.Line>
		<Timeline.CommitList>
			<Timeline.Commit href="/acme/delta/commit/4f2a9c1">
				<Timeline.Subject>Read identifiers with Unicode starts</Timeline.Subject>
				<Timeline.Check><CheckRunIcon state="success" label="All checks passed" /></Timeline.Check>
				<Timeline.Sha>4f2a9c1</Timeline.Sha>
			</Timeline.Commit>
			…
		</Timeline.CommitList>
	</Timeline.Commits>
	<Timeline.Event>
		<Timeline.Icon><EyeIcon /></Timeline.Icon>
		<Timeline.Line>
			<Timeline.Actor>sergio</Timeline.Actor>
			<Timeline.Description>requested a review from ana</Timeline.Description>
			<Timeline.Time>2 days ago</Timeline.Time>
		</Timeline.Line>
	</Timeline.Event>
</Timeline>`;

/** Props for {@link Person}. */
interface PersonProps {
	initials: string;
}

/** A person's small avatar, drawn from their initials. */
function Person(handle: Handle<PersonProps>) {
	return () => (
		<Avatar size="sm">
			<Avatar.Fallback>{handle.props.initials}</Avatar.Fallback>
		</Avatar>
	);
}

/** The `⋯` button a comment's header ends with. */
function CommentMenu() {
	return () => (
		<Button variant="ghost" size="sm" aria-label="Comment actions">
			<EllipsisIcon aria-hidden="true" />
		</Button>
	);
}

/** What the preview registry reads: the title, the source to show, and the markup to draw. */
export default {
	title: "A pull request's conversation",
	code: CODE,
	render: () => (
		<Timeline aria-label="Conversation">
			<Timeline.Comment id="preview-comment-1">
				<Timeline.Avatar>
					<Person initials="SX" />
				</Timeline.Avatar>
				<Timeline.Card>
					<Timeline.Header>
						<Timeline.Line>
							<Timeline.Actor>sergio</Timeline.Actor>
							<Timeline.Description>commented</Timeline.Description>
							<Timeline.Time>2 days ago</Timeline.Time>
						</Timeline.Line>
						<Timeline.Menu>
							<CommentMenu />
						</Timeline.Menu>
					</Timeline.Header>
					<Timeline.Body>
						<p mix={[m(0)]}>
							Identifiers that start with a non-ASCII letter fall through to the error token, so{" "}
							<code>ñandú</code> never parses. This reads the start through the Unicode ID_Start
							table.
						</p>
					</Timeline.Body>
					<Timeline.Reactions>
						<div mix={[hstack({ gap: 1 })]}>
							<Button variant="outline" size="sm" aria-label="3 people reacted with thumbs up">
								👍 3
							</Button>
							<Button variant="outline" size="sm" aria-label="1 person reacted with rocket">
								🚀 1
							</Button>
						</div>
					</Timeline.Reactions>
				</Timeline.Card>
			</Timeline.Comment>
			<Timeline.Commits>
				<Timeline.Icon>
					<GitCommitHorizontalIcon />
				</Timeline.Icon>
				<Timeline.Line>
					<Timeline.Actor>sergio</Timeline.Actor>
					<Timeline.Description>added 2 commits</Timeline.Description>
					<Timeline.Time>2 days ago</Timeline.Time>
				</Timeline.Line>
				<Timeline.CommitList>
					<Timeline.Commit href="/examples/acme/delta/commit/4f2a9c1">
						<Timeline.Subject>Read identifiers with Unicode starts</Timeline.Subject>
						<Timeline.Check>
							<CheckRunIcon state="success" label="All checks passed" />
						</Timeline.Check>
						<Timeline.Sha>4f2a9c1</Timeline.Sha>
					</Timeline.Commit>
					<Timeline.Commit href="/examples/acme/delta/commit/b81d3e7">
						<Timeline.Subject>Drop the ASCII-only fast path</Timeline.Subject>
						<Timeline.Check>
							<CheckRunIcon state="failure" label="1 check failed" />
						</Timeline.Check>
						<Timeline.Sha>b81d3e7</Timeline.Sha>
					</Timeline.Commit>
				</Timeline.CommitList>
			</Timeline.Commits>
			<Timeline.Event>
				<Timeline.Icon>
					<EyeIcon />
				</Timeline.Icon>
				<Timeline.Line>
					<Timeline.Actor>sergio</Timeline.Actor>
					<Timeline.Description>requested a review from ana</Timeline.Description>
					<Timeline.Time>2 days ago</Timeline.Time>
				</Timeline.Line>
			</Timeline.Event>
			<Timeline.Comment id="preview-comment-2">
				<Timeline.Avatar>
					<Person initials="AS" />
				</Timeline.Avatar>
				<Timeline.Card>
					<Timeline.Header>
						<Timeline.Line>
							<Timeline.Actor>ana</Timeline.Actor>
							<Timeline.Description>commented</Timeline.Description>
							<Timeline.Time>yesterday</Timeline.Time>
						</Timeline.Line>
						<Timeline.Menu>
							<CommentMenu />
						</Timeline.Menu>
					</Timeline.Header>
					<Timeline.Body>
						<p mix={[m(0)]}>
							Looks right. Can we keep the fast path for pure ASCII input? The lexer benchmark drops
							8% without it.
						</p>
					</Timeline.Body>
				</Timeline.Card>
			</Timeline.Comment>
		</Timeline>
	),
};
