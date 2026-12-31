/**
 * A support inbox of folders, conversations and the open one side by side: with a conversation open,
 * with none picked, and with the folders folded to their icons. A phone shows one pane at a time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { attrs, css } from "@remix-run/component";
import { ArchiveIcon, InboxIcon, SendIcon, StarIcon } from "@sdxc/icons";
import { bg, borderEdge, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle } from "@sdxc/u/general";
import { grow, hstack, vstack } from "@sdxc/u/layout";
import { bs, is, m, p, pb, pi } from "@sdxc/u/size";
import { aria } from "@sdxc/u/state";
import { text, truncate, weight } from "@sdxc/u/typography";

import { StoryPage } from "../test/story-page.js";

import { SPLIT_VIEW_ITEM_ATTRIBUTE, SplitView, SplitViewToggle } from "./split-view.js";

/** The view's id, which its toggles name. */
const VIEW = "inbox";

/** The inbox's folders, with their unread counts. */
const FOLDERS = [
	{ name: "Inbox", count: 12, icon: InboxIcon },
	{ name: "Starred", count: 3, icon: StarIcon },
	{ name: "Sent", count: 0, icon: SendIcon },
	{ name: "Archive", count: 0, icon: ArchiveIcon },
];

/** The conversations in the inbox, newest first. */
const CONVERSATIONS = [
	{ id: 1, from: "Maya Chen", subject: "Invoice shows the wrong seat count", at: "9:41" },
	{ id: 2, from: "Leo Martins", subject: "Can we move to yearly billing?", at: "9:12" },
	{ id: 3, from: "Priya Nair", subject: "SSO login loops back to the start", at: "Yesterday" },
	{ id: 4, from: "Tom Becker", subject: "Export to CSV drops the last row", at: "Yesterday" },
	{ id: 5, from: "Aiko Tanaka", subject: "Feature request: Slack digest", at: "Mon" },
	{ id: 6, from: "Sam Okafor", subject: "Thanks for the quick fix!", at: "Mon" },
];

/** The folder list, with a toggle that folds it to its icons. */
function FolderNav(_handle: Handle) {
	return () => (
		<nav aria-label="Folders" mix={[vstack({ gap: 1 }), p(2)]}>
			<div mix={[hstack({ gap: 2, align: "center", justify: "between" }), pi(2), pb(1)]}>
				<span mix={[text("xs"), weight("semibold"), fg("neutral.muted")]}>Support</span>
				<SplitViewToggle viewId={VIEW} pane="sidebar" label="Toggle folders" />
			</div>
			{FOLDERS.map((folder) => (
				<a
					key={folder.name}
					href={`/${folder.name.toLowerCase()}`}
					aria-current={folder.name === "Inbox" ? "page" : undefined}
					mix={[
						hstack({ gap: 2, align: "center" }),
						pi(2),
						bs("2rem"),
						rounded("md"),
						text("sm"),
						fg(),
						aria("current", "page", bg("neutral.tint")),
					]}
				>
					<folder.icon size={16} aria-hidden="true" />
					<span mix={grow()}>{folder.name}</span>
					{folder.count > 0 ? (
						<span mix={[text("xs"), fg("neutral.muted")]}>{folder.count}</span>
					) : null}
				</a>
			))}
		</nav>
	);
}

/** The icons the folded sidebar shows. */
function FolderIcons(_handle: Handle) {
	return () => (
		<nav aria-label="Folders" mix={[vstack({ gap: 1, align: "center" }), pb(2)]}>
			<SplitViewToggle viewId={VIEW} pane="sidebar" label="Toggle folders" collapsed />
			{FOLDERS.map((folder) => (
				<a
					key={folder.name}
					href={`/${folder.name.toLowerCase()}`}
					aria-label={folder.name}
					title={folder.name}
					mix={[hstack({ align: "center", justify: "center" }), is("2rem"), bs("2rem"), fg()]}
				>
					<folder.icon size={16} aria-hidden="true" />
				</a>
			))}
		</nav>
	);
}

/** The conversation list, each row a link the j and k keys step through. */
function ConversationList(handle: Handle<{ selected?: number }>) {
	return () => (
		<ul mix={[m(0), p(0), listStyle("none")]}>
			{CONVERSATIONS.map((conversation) => (
				<li key={conversation.id} mix={borderEdge("bottom", { width: 1, color: "neutral" })}>
					<a
						href={`/inbox?c=${conversation.id}`}
						aria-current={conversation.id === handle.props.selected ? "page" : undefined}
						mix={[
							attrs({ [SPLIT_VIEW_ITEM_ATTRIBUTE]: "" }),
							vstack({ gap: 0.5 }),
							pi(3),
							pb(2.5),
							fg(),
							aria("current", "page", bg("neutral.tint")),
						]}
					>
						<span mix={[hstack({ gap: 2, justify: "between" }), text("sm")]}>
							<span mix={[weight("semibold"), truncate()]}>{conversation.from}</span>
							<span mix={[text("xs"), fg("neutral.muted")]}>{conversation.at}</span>
						</span>
						<span mix={[text("sm"), fg("neutral.muted"), truncate()]}>{conversation.subject}</span>
					</a>
				</li>
			))}
		</ul>
	);
}

/** What the stories vary. */
interface InboxProps {
	active: SplitView.Pane;
	layout?: SplitView.Layout;
	selected?: number;
	children: RemixNode;
}

/** The inbox at the window's height; each story keeps its own cookie, so a drag stays in it. */
function Inbox(handle: Handle<InboxProps & { cookie: string }>) {
	return () => {
		let { active, layout, selected, cookie, children } = handle.props;
		return (
			<StoryPage>
				<div mix={css({ blockSize: "100dvh" })}>
					<SplitView id={VIEW} active={active} layout={layout} cookie={cookie}>
						<SplitView.Sidebar resizeLabel="Resize folders">
							<FolderNav />
							<SplitView.Rail>
								<FolderIcons />
							</SplitView.Rail>
						</SplitView.Sidebar>
						<SplitView.List resizeLabel="Resize conversations">
							<ConversationList selected={selected} />
						</SplitView.List>
						<SplitView.Detail>
							<SplitView.Back href="/inbox">Inbox</SplitView.Back>
							{children}
						</SplitView.Detail>
					</SplitView>
				</div>
			</StoryPage>
		);
	};
}

/** The open conversation: its subject and first message. */
function Conversation(_handle: Handle) {
	return () => (
		<article mix={[vstack({ gap: 3 }), p(5)]}>
			<h2 mix={[m(0), text("lg"), weight("semibold")]}>SSO login loops back to the start</h2>
			<p mix={[m(0), text("sm"), fg("neutral.muted")]}>Priya Nair · Yesterday at 16:20</p>
			<p mix={[m(0), text("sm")]}>
				After the Okta change this morning, signing in with SSO sends our team back to the login
				page. Password sign-in still works. Could you check the redirect URL on your side?
			</p>
		</article>
	);
}

export default {
	conversationOpen: () => (
		<Inbox active="detail" selected={3} cookie="story-split-open">
			<Conversation />
		</Inbox>
	),
	nothingPicked: () => (
		<Inbox active="list" cookie="story-split-empty">
			<SplitView.Empty>
				<p>Pick a conversation to read it here.</p>
			</SplitView.Empty>
		</Inbox>
	),
	foldedSidebar: () => (
		<Inbox
			active="detail"
			selected={3}
			layout={{ collapsed: ["sidebar"] }}
			cookie="story-split-folded"
		>
			<Conversation />
		</Inbox>
	),
} satisfies Stories;
