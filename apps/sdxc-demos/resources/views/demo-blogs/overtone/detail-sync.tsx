/**
 * The browser half of Overtone's detail frame: it points links to posts in the visible list at
 * the frame, so opening one swaps only the detail pane, and after each swap moves the list's
 * selection, the document title and the pane's scroll to the post now shown. It also makes a
 * whole list row open its post.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry } from "remix/component";

/** The list pane's id, whose rows decide which links stay inside the frame. */
const LIST_ID = "overtone-list";

/** The detail pane's id, the element the frame's content scrolls in. */
const DETAIL_ID = "overtone-detail";

/** The sidebar pane's id, whose links change section and so reload the whole shell. */
const SIDEBAR_ID = "overtone-sidebar";

/** A post's row in any list, whose title link opens it. */
const ROW_SELECTOR = "[data-slot='overtone-row']";

/** The events at which a link is claimed, early enough for prefetch and for the click itself. */
const CLAIM_EVENTS = ["pointerover", "focusin", "pointerdown", "click"] as const;

namespace OvertoneDetailSync {
	export interface Props {
		/** The frame the detail pane is mounted as. */
		frame: string;
		/** The address of the post the pane shows, matching its list row; none for an overview. */
		selected?: string;
		/** The document title for the pane's page. */
		title: string;
	}
}

/** An address as the list's rows compare it: path and query, on this origin. */
function addressOf(href: string): string | null {
	let url = new URL(href, location.href);
	return url.origin === location.origin ? `${url.pathname}${url.search}` : null;
}

/** The list's rows while the list and the detail pane are both on screen; none otherwise. */
function visibleRows(): HTMLAnchorElement[] {
	let list = document.getElementById(LIST_ID);
	let detail = document.getElementById(DETAIL_ID);
	if (list === null || detail === null) return [];
	if (!list.checkVisibility() || !detail.checkVisibility()) return [];
	return [...list.querySelectorAll<HTMLAnchorElement>("a[href][data-split-view-item]")];
}

/**
 * Keeps the sidebar and the list mounted while posts open. A link to a post the visible list
 * holds, wherever it is (a row, the title bar's arrows, a link in the prose, a related post),
 * loads into the frame; any other link keeps the runtime's whole-page handling, so the list
 * always matches the section it shows. Mounted inside the frame, it re-renders with each swap.
 */
export const OvertoneDetailSync = clientEntry(
	import.meta.url,
	function OvertoneDetailSync(handle: Handle<OvertoneDetailSync.Props>) {
		/**
		 * Marks a link at the moment it is hovered, focused, pressed or clicked: one to a post in
		 * the visible list targets the frame and leaves focus where the reader is, so a keyboard
		 * reader stays on the row they opened; any other link is left alone.
		 */
		function claim(event: Event) {
			let source = event.target instanceof Element ? event.target : null;
			let link = source?.closest<HTMLAnchorElement>("a[href]");
			if (link === null || link === undefined || link.closest(`#${SIDEBAR_ID}`)) return;
			if (link.target === "_blank" || link.getAttribute("href")?.startsWith("#")) return;
			let address = addressOf(link.href);
			let owned = link.hasAttribute("data-overtone-frame");
			if (!owned && link.hasAttribute("data-rmx-target")) return;
			let eligible =
				address !== null && visibleRows().some((row) => addressOf(row.href) === address);
			link.toggleAttribute("data-overtone-frame", eligible);
			if (eligible) {
				link.setAttribute("data-rmx-target", handle.props.frame);
				link.setAttribute("data-rmx-reset-focus", "manual");
				link.setAttribute("data-rmx-reset-scroll", "manual");
			} else {
				link.removeAttribute("data-rmx-target");
				link.removeAttribute("data-rmx-reset-focus");
				link.removeAttribute("data-rmx-reset-scroll");
			}
		}

		/**
		 * Brings the shell in line with the post the frame now shows: its row is the selected
		 * pill, the title names it, and the pane starts at the top for a post it did not show. The
		 * post last shown is kept on the pane, which outlives every swap of the frame inside it.
		 */
		function sync() {
			let { selected, title } = handle.props;
			let target = selected === undefined ? null : addressOf(selected);
			for (let row of document.querySelectorAll<HTMLAnchorElement>(
				`#${LIST_ID} a[href][data-split-view-item]`,
			)) {
				if (target !== null && addressOf(row.href) === target) {
					row.setAttribute("aria-current", "page");
				} else {
					row.removeAttribute("aria-current");
				}
			}
			if (document.title !== title) document.title = title;
			let detail = document.getElementById(DETAIL_ID);
			if (detail === null) return;
			let shown = detail.dataset.overtoneShown;
			if (shown !== undefined && shown !== (selected ?? "")) detail.scrollTop = 0;
			detail.dataset.overtoneShown = selected ?? "";
		}

		/**
		 * Opens a row's post when the row is clicked outside its title link, so the whole row is
		 * the target a list row is expected to be; a click that ends a text selection is kept.
		 */
		function openRow(event: MouseEvent) {
			if (event.defaultPrevented || event.button !== 0) return;
			let source = event.target instanceof Element ? event.target : null;
			if (source === null || source.closest("a, button, input")) return;
			let row = source.closest(ROW_SELECTOR);
			let link = row?.querySelector<HTMLAnchorElement>("a[href]");
			if (link === null || link === undefined) return;
			if (getSelection()?.isCollapsed === false) return;
			link.dispatchEvent(
				new MouseEvent("click", {
					bubbles: true,
					cancelable: true,
					metaKey: event.metaKey,
					ctrlKey: event.ctrlKey,
					shiftKey: event.shiftKey,
				}),
			);
		}

		handle.queueTask(() => {
			if (handle.signal.aborted) return;
			document.addEventListener("click", openRow, { signal: handle.signal });
			for (let type of CLAIM_EVENTS) {
				document.addEventListener(type, claim, { capture: true, signal: handle.signal });
			}
		});

		return () => {
			handle.queueTask(() => {
				if (!handle.signal.aborted) sync();
			});
			return <span hidden data-overtone-detail-sync="" />;
		};
	},
);
