/**
 * The part of a list above the posts on screen: the newer posts, fetched as the reader turns
 * back toward them, with the list scrolled by whatever they add so the posts being read stay
 * where they are. A browser running no script keeps the link to them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixElement } from "remix/component";

import { clientEntry, Frame, ref } from "remix/component";

import { followPlace } from "~/resources/components/reading-place";

/**
 * How far above the screen the newer posts start arriving. Short, since they move the list under
 * the reader: they are fetched as somebody actually turns back toward them. It is applied to the
 * viewport and to the panel the list scrolls in, whose edge would otherwise cut it off.
 */
const REACH = "200px 0px 0px 0px";

/**
 * Every part on the page that sits above the posts. Each is fetched into the one below it, so
 * one arrival grows all of them, and the outermost alone corrects the scroll.
 */
const PARTS_ABOVE = new Set<Element>();

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's props are
 * checked against.
 */
export type NewerPartProps = {
	/** Where the newer posts are fetched from, as a fragment. */
	src: string;
	/** The page those posts are, which the address bar carries while they are being read. */
	url: string;
	/** The page this part sits above, restored as the reader scrolls back down into it. */
	parentUrl?: string;
	/** The link to {@link NewerPartProps.url}, which the posts replace once they arrive. */
	children: RemixElement;
};

/**
 * Calls `onReturn` once the reader has scrolled past `node` and come back to it. A page opened
 * part way down a list starts with this part on screen, and nobody has asked for it yet.
 */
function watchReturn(node: Element, signal: AbortSignal, onReturn: () => void): void {
	let hasLeft = false;

	let observer = new IntersectionObserver(
		(entries) => {
			for (let entry of entries) {
				if (!entry.isIntersecting) {
					hasLeft = true;
				} else if (hasLeft) {
					observer.disconnect();
					onReturn();
					return;
				}
			}
		},
		{ root: document, rootMargin: REACH, scrollMargin: REACH },
	);

	observer.observe(node);
	signal.addEventListener("abort", () => observer.disconnect(), { once: true });
}

/**
 * What the list scrolls in: the app shell's content panel on a wide screen, and the page on a
 * phone. It is asked for at each correction, since resizing the window switches between them.
 */
function scrollerOf(node: Element): Element | Window {
	for (let parent = node.parentElement; parent !== null; parent = parent.parentElement) {
		if (/^(auto|scroll)$/.test(getComputedStyle(parent).overflowY)) return parent;
	}
	return window;
}

/**
 * Scrolls the list by whatever `node` grows, for as long as it is on the page, which also
 * answers content that settles late. A resize observer runs after layout and before paint, so
 * the correction is drawn together with the growth.
 *
 * @param onGrowth - Called after each correction, when the page is back in place.
 */
function holdPlace(node: Element, signal: AbortSignal, onGrowth: () => void): void {
	PARTS_ABOVE.add(node);

	let height = node.getBoundingClientRect().height;

	let observer = new ResizeObserver(() => {
		let grown = node.getBoundingClientRect().height - height;
		if (grown === 0) return;

		height += grown;

		let isOutermost = !Array.from(PARTS_ABOVE).some((part) => part !== node && part.contains(node));
		if (isOutermost) scrollerOf(node).scrollBy({ top: grown, behavior: "instant" });

		onGrowth();
	});

	observer.observe(node);

	signal.addEventListener(
		"abort",
		() => {
			observer.disconnect();
			PARTS_ABOVE.delete(node);
		},
		{ once: true },
	);
}

/**
 * Renders the link, and the frame that takes its place once the reader comes back up to it.
 *
 * @example <NewerPart src="/reading?cursor=a&frame=newer" url="/reading?cursor=a" parentUrl="/reading?cursor=b"><NewerLink … /></NewerPart>
 */
export const NewerPart = clientEntry(
	import.meta.url,
	function NewerPart(handle: Handle<NewerPartProps>) {
		let isRequested = false;

		let watch = ref((node, signal) => {
			let isFollowed = false;

			/**
			 * The address follows the part from its first posts on: a link still standing in for
			 * them is the top of the page already open, so its address stays.
			 */
			holdPlace(node, signal, () => {
				let { parentUrl, url } = handle.props;
				if (!isRequested || isFollowed || parentUrl === undefined) return;
				isFollowed = true;
				followPlace(node, { url, parentUrl, side: "above" }, signal);
			});

			watchReturn(node, signal, () => {
				isRequested = true;
				void handle.update();
			});
		});

		return () => {
			let { children, src } = handle.props;
			return (
				<div mix={[watch]}>{isRequested ? <Frame src={src} fallback={children} /> : children}</div>
			);
		};
	},
);

export default NewerPart;
