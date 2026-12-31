/**
 * The frame around every CMS page: with work waiting in each queue, with the sidebar folded, with
 * no author to show, and with its toasts, a phone's navigation, palette and keyboard help open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { PageHeader } from "@sdxc/ui/app/page-header";

import { STORY_ASSETS, STORY_PICTURE } from "~/app/test/stories";
import { CMSFrame } from "~/resources/layouts/cms";
import routes from "~/routes/web";

/** Every queue with something in it. */
const COUNTS = {
	pendingWebmentions: 12,
	openBookmarkFlags: 3,
	charactersToReview: 1,
	pendingComments: 128,
};

const VIEWER: CMSFrame.Viewer = {
	name: "Ada Lovelace",
	email: "ada@example.com",
	avatar: STORY_PICTURE,
	accountHref: "https://auth.example.com/portal",
};

/** The frame around a heading, with the parts one story changes. */
function Framed(handle: Handle<Partial<CMSFrame.Props> & { children?: RemixNode }>) {
	return () => (
		<CMSFrame
			title="Articles"
			activePath={routes.cms.articles.index.href()}
			assets={STORY_ASSETS}
			collapsed={false}
			counts={COUNTS}
			viewer={VIEWER}
			toasts={[]}
			{...handle.props}
		>
			<PageHeader>
				<PageHeader.Title>Articles</PageHeader.Title>
				<PageHeader.Description>Long-form posts, live and scheduled.</PageHeader.Description>
			</PageHeader>
			{handle.props.children}
		</CMSFrame>
	);
}

export default {
	queuesWaiting: () => <Framed />,
	allCaughtUp: () => <Framed counts={null} />,
	folded: () => <Framed collapsed />,
	noAuthor: () => <Framed viewer={null} />,
	longNames: () => (
		<Framed
			viewer={{
				...VIEWER,
				name: "Augusta Ada King, Countess of Lovelace",
				email: "augusta.ada.king.countess.of.lovelace@analytical-engine.example.com",
			}}
		/>
	),
	toasts: () => (
		<Framed
			toasts={[
				{ id: "saved", color: "success", message: "Article saved" },
				{
					id: "refused",
					color: "danger",
					message: "The cache did not clear. Check the logs before relying on it.",
				},
			]}
		/>
	),
	navigationSheet: () => (
		<Framed>
			<button
				type="button"
				popovertarget="cms-shell-sidebar"
				popovertargetaction="show"
				data-story-press=""
				hidden
			/>
		</Framed>
	),
	commandPalette: () => (
		<Framed>
			<button
				type="button"
				commandfor="cms-palette"
				command="show-modal"
				data-story-press=""
				hidden
			/>
		</Framed>
	),
	keyboardHelp: () => (
		<Framed>
			<button type="button" commandfor="cms-keys" command="show-modal" data-story-press="" hidden />
		</Framed>
	),
} satisfies Stories;
