/**
 * What the stories share: the demo document around a page, and pictures that load from the
 * page itself. The stories server adds the real stylesheets and script to the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { is, maxIs, mi, p } from "@sdxc/u/size";

import DocumentLayout from "~/resources/layouts/document";

/** The assets of a page with nothing of its own to load. */
export const STORY_ASSETS: DocumentAssets = {
	stylesheets: [],
	script: { href: "data:text/javascript,", preloads: [], importMap: { imports: {} } },
};

/** A profile picture that loads from the page itself. */
export const STORY_PICTURE = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path fill="#7a8aa8" d="M0 0h1v1H0z"/></svg>',
)}`;

namespace StoryPage {
	export interface Props {
		children: RemixNode;
		/** Whether the site footer closes the page, which every page outside the docs shell has. */
		siteFooter?: boolean;
		/** Selector of the control the stories browser presses once the page is up. */
		press?: string;
	}
}

/** The document a controller puts around a page, so the page fills its window. */
export function StoryPage(handle: Handle<StoryPage.Props>) {
	return () => (
		<DocumentLayout
			assets={STORY_ASSETS}
			title="Story"
			analytics={false}
			siteFooter={handle.props.siteFooter}
		>
			{handle.props.press ? (
				<div data-story-press={handle.props.press} mix={is("100%")}>
					{handle.props.children}
				</div>
			) : (
				handle.props.children
			)}
		</DocumentLayout>
	);
}

namespace StoryBlock {
	/** Props accepted by {@link StoryBlock}. */
	export interface Props {
		/** The part, laid out by itself. */
		children: RemixNode;
		/** Whether the part sits in the docs shell's reading column, with the page's padding around it. */
		column?: boolean;
		/** What to press once the story loads, to show the part as pressing leaves it. */
		press?: string;
	}
}

/** A part of a page at the full width of the frame, in normal flow, as its section would hold it. */
export function StoryBlock(handle: Handle<StoryBlock.Props>) {
	return () => (
		<div
			data-story-press={handle.props.press}
			mix={handle.props.column ? [is("100%"), maxIs("50rem"), mi("auto"), p(8, 4)] : [is("100%")]}
		>
			{handle.props.children}
		</div>
	);
}
