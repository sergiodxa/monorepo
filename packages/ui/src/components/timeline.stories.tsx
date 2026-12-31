/**
 * What happened during an incident, with a run of checks folded away, and the conversation of a pull
 * request with its comments and commits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import {
	CircleCheckIcon,
	CircleDotIcon,
	EllipsisIcon,
	EyeIcon,
	GitCommitHorizontalIcon,
	MessageSquareIcon,
	RefreshCwIcon,
	RocketIcon,
	UserPlusIcon,
} from "@sdxc/icons";
import { hstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";

import { CheckRunIcon } from "../app/check-runs.js";

import { Avatar } from "./avatar.js";
import { Button } from "./button.js";
import { Timeline } from "./timeline.js";

/** A person's small avatar, drawn from their initials. */
function Person(handle: Handle<{ initials: string }>) {
	return () => (
		<Avatar size="sm">
			<Avatar.Fallback>{handle.props.initials}</Avatar.Fallback>
		</Avatar>
	);
}

/** Props {@link Row} reads. */
interface RowProps {
	icon: RemixNode;
	tone?: Timeline.Tone;
	initials?: string;
	actor: string;
	time: string;
	children: RemixNode;
}

/** An event told in one line, the shape most of the incident takes. */
function Row(handle: Handle<RowProps>) {
	return () => {
		let { icon, tone, initials, actor, time, children } = handle.props;
		return (
			<Timeline.Event tone={tone}>
				<Timeline.Icon>{icon}</Timeline.Icon>
				<Timeline.Line>
					{initials === undefined ? null : (
						<Timeline.Avatar>
							<Person initials={initials} />
						</Timeline.Avatar>
					)}
					<Timeline.Actor>{actor}</Timeline.Actor>
					<Timeline.Description>{children}</Timeline.Description>
					<Timeline.Time>{time}</Timeline.Time>
				</Timeline.Line>
			</Timeline.Event>
		);
	};
}

/** Props {@link Comment} reads. */
interface CommentProps {
	id: string;
	initials: string;
	actor: string;
	time: string;
	children: RemixNode;
	reactions?: RemixNode;
}

/** A comment in its own card, with its menu and the reactions it got. */
function Comment(handle: Handle<CommentProps>) {
	return () => {
		let { id, initials, actor, time, children, reactions } = handle.props;
		return (
			<Timeline.Comment id={id}>
				<Timeline.Avatar>
					<Person initials={initials} />
				</Timeline.Avatar>
				<Timeline.Card>
					<Timeline.Header>
						<Timeline.Line>
							<Timeline.Actor>{actor}</Timeline.Actor>
							<Timeline.Description>commented</Timeline.Description>
							<Timeline.Time>{time}</Timeline.Time>
						</Timeline.Line>
						<Timeline.Menu>
							<Button variant="ghost" size="sm" aria-label="Comment actions">
								<EllipsisIcon aria-hidden="true" />
							</Button>
						</Timeline.Menu>
					</Timeline.Header>
					<Timeline.Body>
						<p mix={m(0)}>{children}</p>
					</Timeline.Body>
					{reactions === undefined ? null : <Timeline.Reactions>{reactions}</Timeline.Reactions>}
				</Timeline.Card>
			</Timeline.Comment>
		);
	};
}

export default {
	incident: () => (
		<Timeline aria-label="Incident activity">
			<Row icon={<CircleDotIcon />} tone="danger" actor="Uptime" time="14:02">
				opened the incident: api.example.com is down from 3 regions
			</Row>
			<Timeline.More>
				<Timeline.Summary>3 more checks</Timeline.Summary>
				<Timeline.MoreList>
					<Row icon={<RefreshCwIcon />} actor="Uptime" time="14:03">
						retried from Frankfurt
					</Row>
					<Row icon={<RefreshCwIcon />} actor="Uptime" time="14:03">
						retried from São Paulo
					</Row>
					<Row icon={<RefreshCwIcon />} actor="Uptime" time="14:04">
						retried from Singapore
					</Row>
				</Timeline.MoreList>
			</Timeline.More>
			<Row icon={<UserPlusIcon />} initials="AS" actor="Ana Souza" time="14:05">
				assigned the incident to herself
			</Row>
			<Timeline.Event>
				<Timeline.Icon>
					<MessageSquareIcon />
				</Timeline.Icon>
				<Timeline.Line>
					<Timeline.Avatar>
						<Person initials="AS" />
					</Timeline.Avatar>
					<Timeline.Actor>Ana Souza</Timeline.Actor>
					<Timeline.Description>commented</Timeline.Description>
					<Timeline.Time>14:09</Timeline.Time>
				</Timeline.Line>
				<Timeline.Body>
					<p mix={m(0)}>The 13:58 deploy changed the database pool size. Rolling it back.</p>
				</Timeline.Body>
			</Timeline.Event>
			<Row icon={<RocketIcon />} tone="brand" actor="deploy-bot" time="14:12">
				deployed v4.2.0 to production
			</Row>
			<Row icon={<CircleCheckIcon />} tone="success" actor="Uptime" time="14:14">
				resolved the incident after 12 minutes
			</Row>
		</Timeline>
	),
	pullRequest: () => (
		<Timeline aria-label="Conversation">
			<Comment
				id="comment-1"
				initials="SX"
				actor="sergio"
				time="2 days ago"
				reactions={
					<div mix={hstack({ gap: 1 })}>
						<Button variant="outline" size="sm" aria-label="3 people reacted with thumbs up">
							👍 3
						</Button>
						<Button variant="outline" size="sm" aria-label="1 person reacted with rocket">
							🚀 1
						</Button>
					</div>
				}
			>
				Identifiers that start with a non-ASCII letter fall through to the error token, so{" "}
				<code>ñandú</code> never parses. This reads the start through the Unicode ID_Start table.
			</Comment>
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
					<Timeline.Commit href="/acme/delta/commit/4f2a9c1">
						<Timeline.Subject>Read identifiers with Unicode starts</Timeline.Subject>
						<Timeline.Check>
							<CheckRunIcon state="success" label="All checks passed" />
						</Timeline.Check>
						<Timeline.Sha>4f2a9c1</Timeline.Sha>
					</Timeline.Commit>
					<Timeline.Commit href="/acme/delta/commit/b81d3e7">
						<Timeline.Subject>Drop the ASCII-only fast path</Timeline.Subject>
						<Timeline.Check>
							<CheckRunIcon state="failure" label="1 check failed" />
						</Timeline.Check>
						<Timeline.Sha>b81d3e7</Timeline.Sha>
					</Timeline.Commit>
				</Timeline.CommitList>
			</Timeline.Commits>
			<Row icon={<EyeIcon />} actor="sergio" time="2 days ago">
				requested a review from ana
			</Row>
			<Comment id="comment-2" initials="AS" actor="ana" time="yesterday">
				Looks right. Can we keep the fast path for pure ASCII input? The lexer benchmark drops 8%
				without it.
			</Comment>
		</Timeline>
	),
} satisfies Stories;
