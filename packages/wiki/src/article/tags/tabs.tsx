/**
 * Views of the same thing, one at a time. Every tab is a `<details>` and the browser keeps one of the
 * set open, so tabs work without script, all of their content is in the page, and following a link or a
 * text search into a closed tab opens it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { borderEdge, fg, outline } from "@sdxc/u/color";
import { cursor, listStyle, raw } from "@sdxc/u/general";
import { block, contents, flex, hidden } from "@sdxc/u/layout";
import { print } from "@sdxc/u/responsive";
import { minIs, pb, pi } from "@sdxc/u/size";
import { detailsContent, focusVisible, hover, when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";

import { Prose } from "../prose.js";
import { printOpen } from "../styles.js";

/** Types of {@link Tabs}. */
export namespace Tabs {
	/** Holds the {@link Tab}s. */
	export interface Props {
		children?: RemixNode;
	}

	/** What makes the tabs of one set exclude each other. */
	export interface Context {
		name: string;
	}
}

/** A set of tabs: their titles in a row that wraps, and the open one's content below. */
export function Tabs(handle: Handle<Tabs.Props, Tabs.Context>) {
	return () => {
		handle.context.set({ name: `${handle.id}-tabs` });
		return (
			<div
				data-wiki-tabs
				mix={[flex(), raw({ flexWrap: "wrap", alignItems: "end" }), minIs(0), print(block())]}
			>
				{handle.props.children}
			</div>
		);
	};
}

/** Types of {@link Tab}. */
export namespace Tab {
	/** The attributes of `<tab title="Hard">`. */
	export interface Props {
		title: string;
		/** Whether the page opens with this tab, which the first of each set does. */
		selected?: boolean;
		children?: RemixNode;
	}
}

/** One tab. Its title stops taking presses while it is open, so a set always shows one. */
export function Tab(handle: Handle<Tab.Props>) {
	return () => {
		let { title, selected, children } = handle.props;
		let { name } = handle.context.get(Tabs);

		return (
			<details
				name={name}
				open={selected}
				mix={[
					contents(),
					detailsContent(raw({ order: 1, flex: "0 0 100%", minInlineSize: 0 })),
					when("&[open] > summary", [
						raw({ pointerEvents: "none", borderBlockEndColor: "var(--ui-brand-fg)" }),
						fg("brand"),
					]),
					print(block()),
					printOpen(),
				]}
			>
				<summary
					mix={[
						block(),
						listStyle(),
						when("&::-webkit-details-marker", hidden()),
						cursor("pointer"),
						pi(3),
						pb(2),
						text("sm"),
						weight("medium"),
						fg("neutral"),
						borderEdge("block-end", { color: "transparent", width: 2 }),
						hover(fg("neutral.emphasis")),
						focusVisible(outline({ color: "brand.ring", offset: -2 })),
					]}
				>
					{title}
				</summary>
				<div mix={[pb(4), borderEdge("block-start", { color: "neutral", width: 1 })]}>
					<Prose>{children}</Prose>
				</div>
			</details>
		);
	};
}
