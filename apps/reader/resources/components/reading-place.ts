/**
 * Which part of a long list the reader is in, kept in the address bar. Every part fetched into
 * the page reports here, so a reload resumes at the posts being read rather than at the page
 * the list was opened on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * How much of the screen a part has to show in to be the one being read, by the side of the
 * opened page it is on. Older posts count once they reach the top tenth. Newer posts count for
 * as long as any of them shows, so the page's own header above the first post belongs to them.
 */
const READING_BANDS = { below: "0px 0px -90% 0px", above: "0px" } as const;

/** The addresses one part of a list answers for. */
export interface PartAddress {
	/** The page the part holds. */
	url: string;
	/** The page the part was fetched into, which holds the posts beside it. */
	parentUrl: string;
	/** Which side of the page it was fetched into the part is on. */
	side: keyof typeof READING_BANDS;
}

/** One part on the page, and whether the reader is in it. */
interface Part extends PartAddress {
	/** How deeply nested the part is: each is fetched into the one before it. */
	depth: number;
	isReading: boolean;
}

/** Every part on the page, shared so that together they settle on one address. */
const PARTS = new Map<Element, Part>();

/** How deeply `node` sits in the document. */
function depthOf(node: Element): number {
	let depth = 0;
	for (let parent = node.parentElement; parent !== null; parent = parent.parentElement) depth += 1;
	return depth;
}

/**
 * Writes the address of the deepest part the reader is in, or of the page the outermost one was
 * fetched into when they are in none. It replaces the history entry, so Back leaves the list in
 * one step however far it was read.
 */
function markPlace(): void {
	let deepest: Part | null = null;
	let outermost: Part | null = null;

	for (let part of PARTS.values()) {
		if (outermost === null || part.depth < outermost.depth) outermost = part;
		if (part.isReading && (deepest === null || part.depth > deepest.depth)) deepest = part;
	}

	let place = deepest?.url ?? outermost?.parentUrl;
	if (place === undefined) return;

	let target = new URL(place, location.href);
	if (target.href === location.href) return;

	history.replaceState(history.state, "", target.href);
}

/**
 * Keeps the address bar on the part `node` holds while the reader is in it. A part also holds
 * whatever was fetched beyond it, so it is left only as the reader turns back toward the page
 * it was fetched into.
 *
 * @param node - The element the part is rendered in.
 * @param address - The page the part holds, and the one it was fetched into.
 * @param signal - Aborts when the part leaves the page.
 */
export function followPlace(node: Element, address: PartAddress, signal: AbortSignal): void {
	let part: Part = { ...address, depth: depthOf(node), isReading: false };
	PARTS.set(node, part);

	let observer = new IntersectionObserver(
		(entries) => {
			let isReading = entries.at(-1)?.isIntersecting ?? false;
			if (signal.aborted || part.isReading === isReading) return;
			part.isReading = isReading;
			markPlace();
		},
		{ root: document, rootMargin: READING_BANDS[address.side] },
	);

	observer.observe(node);

	signal.addEventListener(
		"abort",
		() => {
			observer.disconnect();
			PARTS.delete(node);
		},
		{ once: true },
	);
}
