/**
 * Where a live map's element sits in the page, in CSS pixels: its rectangle, the part no
 * scrolling ancestor clips, and whether a dialog or popover covers it, measured once per
 * animation frame while anything that moves it changes, so the native map can follow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A rectangle in the page's CSS pixels, relative to the viewport. */
export interface MapRect {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Where an element sits: its rectangle, the part of it no scrolling ancestor clips, and whether a dialog or popover covers it. */
export interface MapFrame {
	rect: MapRect;
	clip: MapRect;
	hidden: boolean;
	/** The element's corner radius in CSS pixels, so the map's corners match its box. */
	radius: number;
}

/**
 * Calls `send` with the element's frame whenever it changes, at most once per animation
 * frame, after layout changes, scrolling in any container, resizes, and dialogs or popovers
 * opening and closing; stops when `signal` aborts.
 */
export function followMap(
	element: Element,
	initial: MapFrame,
	signal: AbortSignal,
	send: (frame: MapFrame) => void,
): void {
	let last = JSON.stringify(initial);
	let pending = 0;
	let measure = () => {
		pending = 0;
		let frame = measureMap(element);
		let key = JSON.stringify(frame);
		if (key === last) return;
		last = key;
		send(frame);
	};
	let schedule = () => {
		if (pending === 0 && !signal.aborted) pending = requestAnimationFrame(measure);
	};
	let resize = new ResizeObserver(schedule);
	resize.observe(element);
	resize.observe(document.documentElement);
	let mutations = new MutationObserver(schedule);
	mutations.observe(document.documentElement, {
		subtree: true,
		childList: true,
		attributes: true,
		characterData: true,
	});
	let listen = { capture: true, passive: true, signal };
	document.addEventListener("scroll", schedule, listen);
	document.addEventListener("toggle", schedule, listen);
	document.addEventListener("transitionend", schedule, listen);
	window.addEventListener("resize", schedule, listen);
	signal.addEventListener(
		"abort",
		() => {
			resize.disconnect();
			mutations.disconnect();
			if (pending !== 0) cancelAnimationFrame(pending);
		},
		{ once: true },
	);
}

/**
 * The element's frame: its rectangle, that rectangle cut to the viewport and every ancestor
 * that clips overflow, and `hidden` while it is detached or not rendered, a modal dialog is
 * open outside it, or an open dialog or popover outside it overlaps it.
 */
export function measureMap(element: Element): MapFrame {
	let box = element.getBoundingClientRect();
	let rect = { x: box.x, y: box.y, width: box.width, height: box.height };
	let clip = intersect(rect, {
		x: 0,
		y: 0,
		width: document.documentElement.clientWidth,
		height: document.documentElement.clientHeight,
	});
	for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
		let style = getComputedStyle(parent);
		if (style.overflowX === "visible" && style.overflowY === "visible") continue;
		let edge = parent.getBoundingClientRect();
		clip = intersect(clip, {
			x: edge.x + parent.clientLeft,
			y: edge.y + parent.clientTop,
			width: parent.clientWidth,
			height: parent.clientHeight,
		});
	}
	let shown = element.isConnected && element.checkVisibility();
	let radius = shown ? Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0 : 0;
	return { rect, clip, hidden: !shown || isCovered(element, rect), radius };
}

/** Whether a modal dialog, or an open dialog or popover that overlaps `rect`, sits above the element. */
function isCovered(element: Element, rect: MapRect): boolean {
	for (let layer of document.querySelectorAll("dialog[open], [popover]:popover-open")) {
		if (layer.contains(element)) continue;
		if (layer.matches(":modal")) return true;
		let edge = layer.getBoundingClientRect();
		let overlap = intersect(rect, { x: edge.x, y: edge.y, width: edge.width, height: edge.height });
		if (overlap.width > 0 && overlap.height > 0) return true;
	}
	return false;
}

/** The part two rectangles share, with no width or height when they do not meet. */
function intersect(a: MapRect, b: MapRect): MapRect {
	let x = Math.max(a.x, b.x);
	let y = Math.max(a.y, b.y);
	let width = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - x);
	let height = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - y);
	return { x, y, width, height };
}
