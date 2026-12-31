/**
 * Pointer and arrow-key resize for one handle of a Resizable panel group: turns
 * a press into a `ResizeSession`, feeds it movement along the group's axis, and
 * mirrors solved panel sizes back as CSS custom properties and ARIA values.
 *
 * Why JS: redistributing space between flexible panels — honoring min/max
 * constraints and cascading a shrink once a neighbor bottoms out — has no
 * declarative equivalent for turning a pointer gesture into solved sizes.
 * No-JS baseline: every panel renders at its default size and the boundary
 * between them is fixed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createElement, createMixin, on } from "@remix-run/component";

import type { ResizeSession } from "../behaviors/resize-session.js";

import { trackHostNode } from "../../mixins/track-host-node.js";
import { whileLive } from "../../mixins/while-live.js";
import { isNewPrimaryPress } from "../../utils/is-new-primary-press.js";
import { isRightToLeft, logicalArrowKey } from "../../utils/writing-direction.js";

/**
 * Axis a Resizable panel group lays its panels out along, and the direction
 * `resizeHandle()` reads pointer movement on: `"horizontal"` drags
 * left/right between side-by-side panels; `"vertical"` drags up/down.
 */
export type ResizableAxis = "horizontal" | "vertical";

/**
 * Attribute a Resizable panel group's own host element carries.
 * `resizeHandle()` walks up to the nearest ancestor carrying it to find the
 * group to coordinate, so a nested group's handles never reach outside it.
 */
export const RESIZABLE_GROUP_ATTRIBUTE = "data-resizable-group";

/**
 * Attribute every panel in a Resizable group carries as a direct child of
 * the group's host element. `resizeHandle()` reads matching direct children,
 * in document order, as the panel list `ResizeSession`'s `panels` indexes by.
 */
export const RESIZABLE_PANEL_ATTRIBUTE = "data-resizable-panel";

/**
 * Attribute every handle in a Resizable group carries as a direct child of
 * the group's host element. `resizeHandle()` reads matching direct children,
 * in document order, to resolve which pair of panels its host sits between.
 */
export const RESIZABLE_HANDLE_ATTRIBUTE = "data-resizable-handle";

/**
 * Attribute a panel optionally carries to set the smallest percentage of the
 * group's main-axis size it may shrink to, as a plain number (`"20"`, not
 * `"20%"`). Omitted entirely, a panel is free to shrink to 0.
 */
export const RESIZABLE_PANEL_MIN_ATTRIBUTE = "data-resizable-min";

/**
 * Attribute a panel optionally carries to set the largest percentage of the
 * group's main-axis size it may grow to, as a plain number (`"80"`, not
 * `"80%"`). Omitted entirely, a panel is free to grow to 100.
 */
export const RESIZABLE_PANEL_MAX_ATTRIBUTE = "data-resizable-max";

/**
 * CSS custom property `resizeHandle()` writes on every panel with its
 * current resolved size as a percentage (`"42.5%"`) of the group's
 * main-axis size, letting a panel's own styles read it back directly.
 */
export const RESIZABLE_PANEL_SIZE_PROPERTY = "--ui-resizable-panel-size";

/** How far one arrow press moves a handle, as a percentage of the group's main-axis size. */
const KEY_STEP = 2;

/** The arrow keys, by reading order, that move a handle along each axis, with its direction. */
const ARROW_DIRECTIONS: Record<ResizableAxis, Record<string, number>> = {
	horizontal: { ArrowLeft: -1, ArrowRight: 1 },
	vertical: { ArrowUp: -1, ArrowDown: 1 },
};

/** DOM event type dispatched by {@link resizeHandle} on the panel group once a drag or key press settles a new layout. */
const RESIZABLE_LAYOUT_CHANGE_EVENT = "ui:resizable-layout-change" as const;

declare global {
	interface HTMLElementEventMap {
		[RESIZABLE_LAYOUT_CHANGE_EVENT]: ResizableLayoutChangeEvent;
	}
}

/**
 * Dispatched on a Resizable group's host by {@link resizeHandle} once a
 * drag is released or an arrow key moves the handle, carrying every panel's
 * settled size; a cancelled drag reverts the panels instead of dispatching this.
 */
export class ResizableLayoutChangeEvent extends Event {
	/** Every panel's settled size, min, and max, in group order. */
	readonly panels: readonly ResizeSession.Panel[];

	/**
	 * @param panels Every panel's settled state at the moment the layout settled.
	 */
	constructor(panels: readonly ResizeSession.Panel[]) {
		super(RESIZABLE_LAYOUT_CHANGE_EVENT, { bubbles: true });
		this.panels = panels;
	}
}

/**
 * Finds the nearest enclosing panel group, identified by
 * {@link RESIZABLE_GROUP_ATTRIBUTE}.
 *
 * @param node Handle element to search upward from.
 * @returns The matched group, or `undefined` when `node` sits outside one.
 */
function findGroup(node: HTMLElement): HTMLElement | undefined {
	return node.closest<HTMLElement>(`[${RESIZABLE_GROUP_ATTRIBUTE}]`) ?? undefined;
}

/**
 * Reads every direct child of `groupNode` carrying `attribute`, in document
 * order — the scoping rule every query in this module uses so a nested
 * group's panels and handles never leak into an ancestor's coordination.
 *
 * @param groupNode Panel group element to read direct children of.
 * @param attribute Attribute name identifying the child elements to collect.
 * @returns The matched direct children, in document order.
 */
function queryGroupChildren(groupNode: HTMLElement, attribute: string): HTMLElement[] {
	return Array.from(groupNode.querySelectorAll<HTMLElement>(`:scope > [${attribute}]`));
}

/**
 * Reads a panel's current resolved size off {@link RESIZABLE_PANEL_SIZE_PROPERTY}.
 *
 * @param node Panel element to read.
 * @returns The size, or `undefined` when the property is unset or holds no finite number.
 */
function readPanelSize(node: HTMLElement): number | undefined {
	let raw = getComputedStyle(node).getPropertyValue(RESIZABLE_PANEL_SIZE_PROPERTY).trim();
	if (raw === "") return undefined;

	let value = Number(raw.replace(/%$/, ""));
	return Number.isFinite(value) ? value : undefined;
}

/**
 * Reads every panel's size as a percentage. A group with a panel that declares no size is
 * measured as laid out, so a session starts from what the reader sees; one with no layout yet
 * splits evenly.
 *
 * @param panelNodes A group's panel elements, in document order.
 * @param axis Axis the group resizes along.
 */
function readPanelSizes(panelNodes: readonly HTMLElement[], axis: ResizableAxis): number[] {
	let declared = panelNodes.map((node) => readPanelSize(node));
	if (declared.every((size) => size !== undefined)) return declared;

	let measured = panelNodes.map((node) => measureSize(node, axis));
	let total = measured.reduce((sum, size) => sum + size, 0);
	return measured.map((size) => (total > 0 ? (size / total) * 100 : 100 / panelNodes.length));
}

/**
 * Reads a panel's numeric constraint attribute (`min` or `max`), returning
 * `undefined` when the attribute is absent or doesn't hold a finite number —
 * letting `ResizeSession.start()` fall back to its own default in either case.
 *
 * @param node Panel element to read.
 * @param attribute Constraint attribute to read off it.
 */
function readPanelConstraint(node: HTMLElement, attribute: string): number | undefined {
	let raw = node.getAttribute(attribute);
	if (raw === null) return undefined;

	let value = Number(raw);
	return Number.isFinite(value) ? value : undefined;
}

/**
 * Builds the `ResizeSession.PanelInput` snapshot `start()` needs from a
 * group's panel elements: id and min/max each fall back to a default — a
 * positional id and `start()`'s own limits.
 *
 * @param panelNodes A group's panel elements, in document order.
 * @param axis Axis the group resizes along.
 * @returns The matching panel snapshot, in the same order.
 */
function readPanelInputs(
	panelNodes: readonly HTMLElement[],
	axis: ResizableAxis,
): ResizeSession.PanelInput[] {
	let sizes = readPanelSizes(panelNodes, axis);

	return panelNodes.map((node, index) => ({
		id: node.id || `panel-${index}`,
		size: sizes[index] ?? 0,
		min: readPanelConstraint(node, RESIZABLE_PANEL_MIN_ATTRIBUTE),
		max: readPanelConstraint(node, RESIZABLE_PANEL_MAX_ATTRIBUTE),
	}));
}

/**
 * Reads the pointer coordinate `ResizeSession.move()` solves against, growing from the first
 * panel to the last: `clientY` for `"vertical"`, and `clientX` for `"horizontal"`, negated
 * where the panels lay out right to left.
 *
 * @param event Pointer event to read a coordinate from.
 * @param axis Axis the enclosing group resizes along.
 * @param node Handle being dragged, whose writing direction the panels follow.
 */
function axisPointerPosition(event: PointerEvent, axis: ResizableAxis, node: Element): number {
	if (axis === "vertical") return event.clientY;
	return isRightToLeft(node) ? -event.clientX : event.clientX;
}

/**
 * Measures `node`'s size along `axis`, in pixels. For a group, that is the unit
 * `ResizeSession` converts pixel pointer deltas against to solve percentage
 * sizes.
 *
 * @param node Panel or panel group element to measure.
 * @param axis Axis the group resizes along.
 */
function measureSize(node: HTMLElement, axis: ResizableAxis): number {
	let rect = node.getBoundingClientRect();
	return axis === "horizontal" ? rect.width : rect.height;
}

/**
 * Resolves the group a handle belongs to, its panels, and the handle's place among its
 * siblings.
 *
 * @param node Handle element.
 * @returns The parts, or `undefined` when the handle has no panel pair to resize.
 */
function readGroup(
	node: HTMLElement,
): { groupNode: HTMLElement; panelNodes: HTMLElement[]; handleIndex: number } | undefined {
	let groupNode = findGroup(node);
	if (!groupNode) return undefined;

	let panelNodes = queryGroupChildren(groupNode, RESIZABLE_PANEL_ATTRIBUTE);
	let handleIndex = queryGroupChildren(groupNode, RESIZABLE_HANDLE_ATTRIBUTE).indexOf(node);
	if (handleIndex === -1 || panelNodes.length < 2) return undefined;
	return { groupNode, panelNodes, handleIndex };
}

/**
 * Writes the size and limits of the panel before a handle onto the handle, the values a
 * focusable separator announces.
 *
 * @param node Handle element.
 * @param panel The panel before it, its limits defaulting to the whole group.
 */
function writeHandleValue(node: HTMLElement, panel: ResizeSession.PanelInput): void {
	node.setAttribute("aria-valuenow", String(Math.round(panel.size)));
	node.setAttribute("aria-valuemin", String(Math.round(panel.min ?? 0)));
	node.setAttribute("aria-valuemax", String(Math.round(panel.max ?? 100)));
}

/**
 * Rounds a solved percentage to two decimal places before it's written to
 * {@link RESIZABLE_PANEL_SIZE_PROPERTY}, so a repeating fraction from
 * `ResizeSession`'s division doesn't land as a long floating-point string.
 *
 * @param value Percentage to round.
 */
function roundPercent(value: number): number {
	return Math.round(value * 100) / 100;
}

/**
 * Adds drag and arrow-key resizing to one handle of a Resizable panel group, sharing
 * `session` with the group's other handles, and keeps its `aria-value*` on the panel before it.
 * A mixin placed earlier can claim a key by calling `preventDefault()`.
 *
 * @param axis Axis the enclosing group resizes along.
 * @param session Resize session shared by every handle in the same panel group.
 * @example
 * let session = new ResizeSession();
 * <div data-resizable-group>
 *   <section data-resizable-panel id="sidebar">Sidebar</section>
 *   <div
 *     data-resizable-handle
 *     role="separator"
 *     aria-orientation="vertical"
 *     aria-label={resizeSidebarLabel}
 *     tabIndex={0}
 *     mix={resizeHandle("horizontal", session)}
 *   />
 *   <section data-resizable-panel id="content">Content</section>
 * </div>
 */
export const resizeHandle = createMixin<HTMLElement, [axis: ResizableAxis, session: ResizeSession]>(
	(handle) => {
		let getHostNode = trackHostNode(handle);
		let activePointerId: number | undefined;
		let currentAxis: ResizableAxis | undefined;

		handle.addEventListener("insert", (event) => {
			let group = readGroup(event.node);
			if (!group || !currentAxis) return;
			let panel = readPanelInputs(group.panelNodes, currentAxis)[group.handleIndex];
			if (panel) writeHandleValue(event.node, panel);
		});

		let follow = whileLive(handle, (session: ResizeSession, signal) => {
			session.addEventListener("change", () => syncLayout(session), { signal });
			signal.addEventListener("abort", () => {
				if (activePointerId !== undefined) session.cancel();
			});
		});

		/** Mirrors `session`'s resolved sizes onto their panel elements, and this handle's adjacent panel onto its own ARIA value attributes. */
		function syncLayout(session: ResizeSession): void {
			let hostNode = getHostNode();
			if (!hostNode) return;

			let groupNode = findGroup(hostNode);
			if (!groupNode) return;

			let panels = session.panels;
			let panelNodes = queryGroupChildren(groupNode, RESIZABLE_PANEL_ATTRIBUTE);

			for (let index = 0; index < panelNodes.length; index++) {
				let panel = panels[index];
				let panelNode = panelNodes[index];
				if (panel && panelNode) {
					panelNode.style.setProperty(
						RESIZABLE_PANEL_SIZE_PROPERTY,
						`${roundPercent(panel.size)}%`,
					);
				}
			}

			let handleNodes = queryGroupChildren(groupNode, RESIZABLE_HANDLE_ATTRIBUTE);
			let handleIndex = handleNodes.indexOf(hostNode);
			let adjacentPanel = handleIndex === -1 ? undefined : panels[handleIndex];
			if (adjacentPanel) writeHandleValue(hostNode, adjacentPanel);
		}

		return (axis, session) => {
			follow(session);
			currentAxis = axis;

			return createElement(handle.element, {
				mix: [
					on<HTMLElement, "pointerdown">("pointerdown", (event) => {
						if (!isNewPrimaryPress(event, activePointerId)) return;

						let hostNode = getHostNode();
						if (!hostNode || session.isActive) return;

						let group = readGroup(hostNode);
						if (!group) return;
						let { groupNode, panelNodes, handleIndex } = group;

						activePointerId = event.pointerId;
						hostNode.setPointerCapture(event.pointerId);

						session.start({
							handleIndex,
							panels: readPanelInputs(panelNodes, axis),
							pointerPosition: axisPointerPosition(event, axis, hostNode),
							groupSize: measureSize(groupNode, axis),
						});
					}),
					on<HTMLElement, "pointermove">("pointermove", (event) => {
						if (event.pointerId !== activePointerId || !session.isActive) return;
						session.move(axisPointerPosition(event, axis, event.currentTarget));
					}),
					on<HTMLElement, "pointerup">("pointerup", (event) => {
						let hostNode = getHostNode();
						if (event.pointerId !== activePointerId || !hostNode) return;
						activePointerId = undefined;

						session.end();
						findGroup(hostNode)?.dispatchEvent(new ResizableLayoutChangeEvent(session.panels));
					}),
					on<HTMLElement, "pointercancel">("pointercancel", (event) => {
						if (event.pointerId !== activePointerId) return;
						activePointerId = undefined;
						session.cancel();
					}),
					on<HTMLElement, "keydown">("keydown", (event) => {
						if (event.key === "Escape" && activePointerId !== undefined) {
							activePointerId = undefined;
							session.cancel();
							return;
						}

						let direction = ARROW_DIRECTIONS[axis][logicalArrowKey(event.key, event.currentTarget)];
						if (direction === undefined || event.defaultPrevented || session.isActive) return;
						if (event.metaKey || event.ctrlKey || event.altKey) return;

						let node = event.currentTarget;
						let group = readGroup(node);
						if (!group || node.getAttribute("aria-disabled") === "true") return;

						event.preventDefault();
						let panels = readPanelInputs(group.panelNodes, axis);
						session.start({
							handleIndex: group.handleIndex,
							panels,
							pointerPosition: 0,
							groupSize: 100,
						});
						session.move(direction * KEY_STEP);
						session.end();
						group.groupNode.dispatchEvent(new ResizableLayoutChangeEvent(session.panels));
					}),
				],
			});
		};
	},
);
