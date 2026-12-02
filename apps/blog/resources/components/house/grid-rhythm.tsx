/**
 * Sets the text of a room drawn on grid paper on the paper's lines, the way someone writes on
 * it: each marked block is padded down until its first baseline sits on a grid line, and its
 * line height, a whole number of squares, keeps every later line on one too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, ref } from "remix/component";

/** Props of {@link GridRhythm}, serialized into the page for hydration. */
export type GridRhythmProps = {
	/** The grid's square, in pixels, as the room's floor draws it. */
	step: number;
};

/** How many times the blocks are measured again, in case a nudge moved one already set. */
const PASSES = 3;

/** The marker every block written on the grid carries. */
export const GRID_LINE = "data-grid-line";

/**
 * The distance from the bottom of a glyph's box to its baseline in `element`'s font, read
 * from the font's own descent so it matches the box a text range reports.
 */
function descentOf(element: Element): number {
	let context = document.createElement("canvas").getContext("2d");
	if (context === null) return 0;
	let style = getComputedStyle(element);
	context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
	return context.measureText("x").fontBoundingBoxDescent;
}

/** Where the first line of `element` sits its baseline, in viewport pixels; `null` without text. */
function firstBaseline(element: Element): number | null {
	let walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
		acceptNode: (node) =>
			node.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
	});
	let text = walker.nextNode();
	if (text === null || text.parentElement === null) return null;
	let range = document.createRange();
	let start = (text.textContent ?? "").search(/\S/);
	range.setStart(text, start);
	range.setEnd(text, start + 1);
	let box = range.getClientRects()[0];
	if (box === undefined) return null;
	return box.bottom - descentOf(text.parentElement);
}

/**
 * The padding that puts a baseline on the grid: down to the next line, or up to the one above
 * when the block's current padding allows and that is the shorter move.
 */
function snappedPadding(current: number, offset: number, step: number): number {
	let past = ((offset % step) + step) % step;
	let down = (step - past) % step;
	if (past <= current && past < down) return current - past;
	return current + down;
}

/** The marker a vertically centred column of written blocks carries. */
const GRID_COLUMN = "data-grid-column";

/**
 * Holds each marked column where centring put it, so padding a block inside pushes down only
 * the blocks after it rather than re-centring the whole column around the change.
 */
function pinColumns(root: Element): void {
	for (let column of root.querySelectorAll<HTMLElement>(`[${GRID_COLUMN}]`)) {
		column.style.alignSelf = "";
		column.style.marginBlockStart = "";
		let parent = column.parentElement;
		if (parent === null) continue;
		let offset = column.getBoundingClientRect().top - parent.getBoundingClientRect().top;
		let padding = Number.parseFloat(getComputedStyle(parent).paddingBlockStart) || 0;
		column.style.alignSelf = "start";
		column.style.marginBlockStart = `${offset - padding}px`;
	}
}

/**
 * Pads every marked block in `root` onto the grid whose lines start at `origin`'s top, in
 * document order, from no padding at all, so a block never keeps a nudge it no longer needs.
 */
function align(root: Element, origin: Element, step: number): void {
	let blocks = Array.from(root.querySelectorAll<HTMLElement>(`[${GRID_LINE}]`));
	for (let block of blocks) block.style.paddingBlockStart = "";
	pinColumns(root);
	for (let pass = 0; pass < PASSES; pass += 1) {
		let moved = false;
		for (let block of blocks) {
			let baseline = firstBaseline(block);
			if (baseline === null) continue;
			let current = Number.parseFloat(block.style.paddingBlockStart) || 0;
			let offset = baseline - origin.getBoundingClientRect().top;
			let next = snappedPadding(current, offset, step);
			if (Math.abs(next - current) < 0.5) continue;
			block.style.paddingBlockStart = `${next}px`;
			moved = true;
		}
		if (!moved) return;
	}
}

/**
 * Aligns the `<main>` it sits in once the fonts are in, and again whenever the page or anything
 * above the text changes size, as when the text rewraps or an image or island settles; the
 * floor it aligns to is the room's, marked `data-room-floor`. It renders nothing a reader sees.
 */
export const GridRhythm = clientEntry(
	import.meta.url,
	function GridRhythm(handle: Handle<GridRhythmProps>) {
		/** Starts aligning once the marker is in the page, until the island goes away. */
		function watch(node: HTMLElement, signal: AbortSignal) {
			let root = node.closest("main");
			let origin = node.closest<HTMLElement>("[data-room-floor]");
			if (root === null || origin === null) return;
			let settled = "";
			let frame = 0;
			let size = () => `${origin.offsetWidth}x${origin.offsetHeight}`;
			let run = () => {
				if (signal.aborted) return;
				align(root, origin, handle.props.step);
				settled = size();
			};
			void document.fonts.ready.then(run);
			let observer = new ResizeObserver(() => {
				if (size() === settled) return;
				cancelAnimationFrame(frame);
				frame = requestAnimationFrame(run);
			});
			observer.observe(origin);
			signal.addEventListener("abort", () => {
				observer.disconnect();
				cancelAnimationFrame(frame);
			});
		}

		return () => <span hidden mix={[ref(watch)]} />;
	},
);
