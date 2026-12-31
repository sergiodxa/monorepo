/**
 * The editor as a Remix component: a `contenteditable` area drawn from a Markdown document,
 * registered tags as islands with their own attribute fields and content editor, and a
 * hidden field carrying the document when the editor sits in a form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props, RemixNode } from "@remix-run/component";
import type { Markdown } from "@sdxc/markdown";
import type { MarkdownComponent } from "@sdxc/markdown/remix";

import { attrs, createRoot, css, on, ref } from "@remix-run/component";
import { toRemix } from "@sdxc/markdown/remix";

import type { IslandRenderer, NodeViewFactory } from "./lib/dom.js";
import type { Patch } from "./lib/patch.js";
import type { EditorState } from "./lib/state.js";
import type { Suggestions } from "./lib/suggest.js";
import type { Collaboration } from "./lib/sync.js";

import { anchorsOf, blockHoverOf, DRAGGING } from "./anchors.js";
import { topLevelIndex, viewKey } from "./lib/dom.js";
import { Editor } from "./lib/editor.js";
import { isCollapsed } from "./lib/state.js";
import { isBlockTag, NO_POSITION } from "./lib/tree.js";

/** Dispatched from the drawn element after an edit, so a Remix ancestor listens with `on()`. */
export class WysiwygChangeEvent extends Event {
	readonly document: Markdown.Document;
	/** What the edit changed. */
	readonly patch: Patch;
	/** `undefined` for an edit made in this editor, otherwise the origin given to `apply`. */
	readonly origin: string | undefined;

	/**
	 * @param document - The document the edit produced
	 * @param patch - The patch from the previous document to this one
	 * @param origin - Where the patch came from, when it came through `apply`
	 */
	constructor(document: Markdown.Document, patch: Patch, origin?: string) {
		super("wysiwyg:change", { bubbles: true });
		this.document = document;
		this.patch = patch;
		this.origin = origin;
	}
}

/** Dispatched from the drawn element when the selection or pending marks change, for a toolbar. */
export class WysiwygSelectEvent extends Event {
	readonly state: EditorState;

	/** @param state - The state holding the new selection */
	constructor(state: EditorState) {
		super("wysiwyg:select", { bubbles: true });
		this.state = state;
	}
}

declare global {
	interface HTMLElementEventMap {
		"wysiwyg:change": WysiwygChangeEvent;
		"wysiwyg:select": WysiwygSelectEvent;
	}
}

/** Props for {@link WysiwygEditor}: the editor it draws and how, beside every native `<div>` attribute. */
export interface WysiwygEditorProps extends Omit<Props<"div">, "children" | "contentEditable"> {
	/** The editor to draw; the caller keeps it to run commands and listen for its events. */
	editor: Editor;
	/** Components that draw tags and other islands, as `toRemix` takes them. */
	components?: Record<string, MarkdownComponent>;
	/**
	 * Submits the document under this name when the editor sits in a form, as the tree's JSON
	 * without positions; the server checks it and converts it to whatever it stores.
	 */
	name?: string;
	/** Lets the writer read, select and copy but not edit, as a read-only field does; follows the prop live. */
	readOnly?: boolean;
	/**
	 * Refuses edits as `readOnly` does, leaves the tab order and disables the hidden field, so
	 * the form posts nothing for it, as a disabled form control does.
	 */
	disabled?: boolean;
}

/**
 * Draws an {@link Editor} as a `contenteditable` area and attaches it while mounted. With a
 * `name` it posts the document from a hidden field, and a form reset puts back the document
 * it mounted with. `aria-placeholder` shows while empty; `--wysiwyg-*` restyle it.
 *
 * @example let editor = new Editor(document); <WysiwygEditor editor={editor} name="body" />
 */
export function WysiwygEditor(handle: Handle<WysiwygEditorProps>) {
	let hidden: HTMLInputElement | undefined;
	let caretAnchor: HTMLElement | undefined;
	let selectionAnchor: HTMLElement | undefined;
	let blockAnchor: HTMLElement | undefined;
	let dropLine: HTMLElement | undefined;
	let start = handle.props.editor.state;
	let startValue = handle.props.editor.serialize(start.document);

	/** Attaches the editor to its element for as long as the element is mounted. */
	function mount(node: HTMLDivElement, signal: AbortSignal): void {
		let editor = handle.props.editor;
		let options = editor.options;
		editor.attach(node, {
			islands: islandRenderer(options.markdown, handle.props.components),
			views: (block) => (isBlockTag(block) ? TAG_FRAME_VIEW : undefined),
			signal,
		});
		editor.addEventListener(
			"change",
			(event) => {
				writeHidden(event.document);
				node.dispatchEvent(new WysiwygChangeEvent(event.document, event.patch, event.origin));
			},
			{ signal },
		);
		editor.addEventListener(
			"select",
			(event) => {
				node.dispatchEvent(new WysiwygSelectEvent(event.state));
				placeAnchors();
			},
			{ signal },
		);
		let hover = blockHoverOf(editor);
		node.addEventListener(
			"pointermove",
			(event) => {
				let index = topLevelIndex(node, event.target);
				if (index !== undefined) hover.show(index);
			},
			{ signal },
		);
		node.addEventListener("pointerleave", () => hover.hideSoon(), { signal });
		hover.addEventListener("change", () => placeAnchors(), { signal });
		node.addEventListener("dragover", (event) => dragOver(node, event), { signal });
		node.addEventListener("drop", (event) => drop(node, event), { signal });
		node.addEventListener(
			"dragleave",
			(event) => {
				if (!node.contains(event.relatedTarget as Node | null)) showDrop(undefined);
			},
			{ signal },
		);
		let resized = new ResizeObserver(() => placeAnchors());
		resized.observe(node);
		signal.addEventListener("abort", () => resized.disconnect());
		placeAnchors();
		node.closest("form")?.addEventListener("reset", () => editor.reset(start.document), { signal });
	}

	/**
	 * Moves the caret and selection anchors over what they name, measured against the frame
	 * they sit in. They stay visible empty boxes: the browser hides anything anchored to a
	 * hidden anchor, so a popover follows the text and disappears only when it scrolls away.
	 */
	function placeAnchors(): void {
		let editor = handle.props.editor;
		let frame = caretAnchor?.parentElement?.getBoundingClientRect();
		if (!frame) return;
		place(caretAnchor, editor.rectAt(editor.state.selection.focus), frame);
		place(selectionAnchor, editor.selectionRect(), frame);
		let index = blockHoverOf(editor).index;
		let block = index === undefined ? undefined : editor.root?.children[index];
		if (blockAnchor) blockAnchor.hidden = block === undefined;
		place(blockAnchor, block?.getBoundingClientRect(), frame);
	}

	/** @returns Where blocks dropped at `y` would go: before the first block whose middle is below it */
	function dropTarget(node: HTMLElement, y: number): number {
		let children = [...node.children];
		let index = children.findIndex((child) => {
			let box = child.getBoundingClientRect();
			return y < box.top + box.height / 2;
		});
		return index === -1 ? children.length : index;
	}

	/** Shows where a block dragged by its handle would land, and lets it drop there. */
	function dragOver(node: HTMLElement, event: DragEvent): void {
		if (DRAGGING.value?.editor !== handle.props.editor || !handle.props.editor.editable) return;
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
		showDrop(dropTarget(node, event.clientY));
	}

	/** Moves the dragged blocks to where they were dropped. */
	function drop(node: HTMLElement, event: DragEvent): void {
		if (DRAGGING.value?.editor !== handle.props.editor) return;
		event.preventDefault();
		let target = dropTarget(node, event.clientY);
		showDrop(undefined);
		DRAGGING.value = undefined;
		handle.props.editor.moveBlocks(target);
	}

	/** Draws the drop line above the block at `target`, below the last for the end, or hides it. */
	function showDrop(target: number | undefined): void {
		let root = handle.props.editor.root;
		let frame = dropLine?.parentElement?.getBoundingClientRect();
		if (!dropLine || !root || !frame) return;
		dropLine.hidden = target === undefined;
		if (target === undefined) return;
		let children = root.children;
		let before = children[target]?.getBoundingClientRect();
		let last = children[children.length - 1]?.getBoundingClientRect();
		let y = before ? before.top : (last?.bottom ?? frame.top);
		let box = root.getBoundingClientRect();
		dropLine.style.top = `${y - frame.top - 1}px`;
		dropLine.style.left = `${box.left - frame.left}px`;
		dropLine.style.width = `${box.width}px`;
	}

	/**
	 * Keeps the hidden field holding the document and fires `input` from it when that changes,
	 * so whatever watches the form for edits sees the editor's as a field's.
	 */
	function writeHidden(document: Markdown.Document): void {
		if (!hidden) return;
		let written = handle.props.editor.serialize(document);
		if (written === hidden.value) return;
		hidden.value = written;
		hidden.dispatchEvent(new Event("input", { bubbles: true }));
	}

	return () => {
		let {
			editor,
			components: _components,
			name,
			readOnly = false,
			disabled = false,
			mix,
			...native
		} = handle.props;
		editor.readOnly = readOnly;
		editor.disabled = disabled;
		let names = anchorsOf(editor);
		return (
			<div
				mix={css({ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", position: "relative" })}
			>
				<span
					aria-hidden="true"
					data-wysiwyg-anchor="caret"
					mix={[
						css({ position: "absolute", pointerEvents: "none" }),
						ref((element) => {
							caretAnchor = element;
							element.style.setProperty("anchor-name", names.caret);
						}),
					]}
				/>
				<span
					aria-hidden="true"
					data-wysiwyg-anchor="block"
					hidden
					mix={[
						css({ position: "absolute", pointerEvents: "none" }),
						ref((element) => {
							blockAnchor = element;
							element.style.setProperty("anchor-name", names.block);
						}),
					]}
				/>
				<span
					aria-hidden="true"
					data-wysiwyg-drop=""
					hidden
					mix={[
						css({
							position: "absolute",
							height: "2px",
							pointerEvents: "none",
							background: "var(--wysiwyg-drop-color, var(--ui-accent-solid, #2563eb))",
							"&[hidden]": { display: "none" },
						}),
						ref((element) => (dropLine = element)),
					]}
				/>
				<span
					aria-hidden="true"
					data-wysiwyg-anchor="selection"
					mix={[
						css({ position: "absolute", pointerEvents: "none" }),
						ref((element) => {
							selectionAnchor = element;
							element.style.setProperty("anchor-name", names.selection);
						}),
					]}
				/>
				<div
					data-wysiwyg=""
					mix={[
						attrs(native),
						css({
							minHeight: "var(--wysiwyg-min-height, 6rem)",
							padding: "var(--wysiwyg-padding, 0.75rem 1rem)",
							border: "var(--wysiwyg-border, 1px solid var(--ui-neutral-border, #d4d4d8))",
							borderRadius: "var(--wysiwyg-radius, 0.5rem)",
							outline: "none",
							lineHeight: "var(--wysiwyg-line-height, 1.6)",
							whiteSpace: "pre-wrap",
							overflowWrap: "anywhere",
							'&[aria-invalid="true"]': {
								borderColor: "var(--wysiwyg-invalid-border, var(--ui-danger-border, #dc2626))",
							},
							"&:focus-visible": {
								borderColor: "var(--wysiwyg-focus-border, var(--ui-accent-border, #2563eb))",
								boxShadow:
									"var(--wysiwyg-focus-ring, 0 0 0 3px var(--ui-accent-ring, rgb(37 99 235 / 0.25)))",
							},
							"&[aria-placeholder] > p:only-child:has(> br[data-filler]:only-child)": {
								position: "relative",
							},
							"&[aria-placeholder] > p:only-child:has(> br[data-filler]:only-child)::before": {
								content: "var(--wysiwyg-placeholder)",
								position: "absolute",
								insetInlineStart: 0,
								color: "var(--wysiwyg-placeholder-color, var(--ui-neutral-fg-muted, #71717a))",
								pointerEvents: "none",
							},
							"& > :first-child": { marginTop: 0 },
							"& > :last-child": { marginBottom: 0 },
							"& > :not([data-caret])": {
								contentVisibility: "auto",
								containIntrinsicSize: "auto var(--wysiwyg-block-size, 1.6em)",
							},
							"& p": { margin: "0 0 0.75rem" },
							"&[data-blocks-selected]": { caretColor: "transparent" },
							"&[data-blocks-selected] ::selection": { background: "transparent" },
							"& > [data-block-selected]": {
								borderRadius: "0.25rem",
								background:
									"var(--wysiwyg-block-selected, color-mix(in srgb, Highlight 24%, transparent))",
							},
							"& :is(h1, h2, h3, h4, h5, h6)": {
								margin: "1.25em 0 0.5em",
								fontFamily: "var(--wysiwyg-heading-font, inherit)",
								fontWeight: "var(--wysiwyg-heading-weight, 650)",
								lineHeight: "1.25",
							},
							"& h1": { fontSize: "var(--wysiwyg-h1-size, 1.75em)" },
							"& h2": { fontSize: "var(--wysiwyg-h2-size, 1.4em)" },
							"& h3": { fontSize: "var(--wysiwyg-h3-size, 1.2em)" },
							"& :is(h4, h5, h6)": { fontSize: "var(--wysiwyg-h4-size, 1em)" },
							"& hr": {
								margin: "1.5rem 0",
								border: "none",
								borderTop: "var(--wysiwyg-rule, 1px solid var(--ui-neutral-border, #d4d4d8))",
							},
							"& li > p": { margin: 0 },
							"& :is(ul, ol)": { margin: "0 0 0.75rem", paddingLeft: "1.5rem" },
							"& ul": { listStyle: "disc" },
							"& ol": { listStyle: "decimal" },
							"& li[data-task]": { listStyle: "none", position: "relative" },
							"& li[data-task] > input[data-check]": {
								position: "absolute",
								left: "-1.4rem",
								top: "0.35em",
								margin: 0,
								cursor: "pointer",
							},
							"& blockquote": {
								margin: "0 0 0.75rem",
								paddingLeft: "1rem",
								borderLeft: "3px solid var(--ui-neutral-border-strong, #a1a1aa)",
							},
							"& pre": {
								margin: "0 0 0.75rem",
								padding: "0.75rem 1rem",
								borderRadius: "0.375rem",
								backgroundColor: "var(--ui-neutral-bg-tint, #f4f4f5)",
								whiteSpace: "pre-wrap",
							},
							"& :is(code, pre)": { fontFamily: "ui-monospace, monospace", fontSize: "0.9em" },
							"& div[data-island]": {
								margin: "0 0 0.75rem",
								borderRadius: "0.375rem",
								userSelect: "none",
							},
							"& span[data-island]:not([data-component])": {
								padding: "0 0.25rem",
								borderRadius: "0.25rem",
								backgroundColor: "var(--ui-neutral-bg-tint, #f4f4f5)",
							},
						}),
						css({ "--wysiwyg-placeholder": JSON.stringify(native["aria-placeholder"] ?? "") }),
						ref(mount),
						mix,
					]}
				/>
				{name ? (
					<input
						type="hidden"
						name={name}
						defaultValue={startValue}
						disabled={disabled}
						mix={ref((node) => (hidden = node))}
					/>
				) : null}
			</div>
		);
	};
}

/** Props for {@link WysiwygSuggestions}. */
export interface WysiwygSuggestionsProps<Item> extends Omit<
	Props<"div">,
	"children" | "popover" | "role"
> {
	/** The menu's state, also passed to the editor among its extensions. */
	suggestions: Suggestions<Item>;
	/** The editor the menu follows, whose caret anchors it. */
	editor: Editor;
	/** Draws one item; `active` is the one Enter picks. */
	children: (item: Item, context: { active: boolean }) => RemixNode;
}

/**
 * A suggestion menu as a native popover below the caret, open while `suggestions` is: the
 * arrow keys move its highlight from the editor, and a click or Enter picks. It draws the
 * items and nothing else, so the slash menu, mentions and emoji share it.
 *
 * @example <WysiwygSuggestions suggestions={slash} editor={editor}>{(item) => item.label}</WysiwygSuggestions>
 */
export function WysiwygSuggestions<Item>(handle: Handle<WysiwygSuggestionsProps<Item>>) {
	let id = `${anchorsOf(handle.props.editor).caret.slice(2)}-suggestions-${handle.id}`;

	/** Shows and hides the popover with the menu and redraws it, for as long as it is mounted. */
	function follow(element: HTMLDivElement, signal: AbortSignal): void {
		element.style.setProperty("position-anchor", anchorsOf(handle.props.editor).caret);
		handle.props.suggestions.addEventListener(
			"change",
			() => {
				let { open, items, index } = handle.props.suggestions;
				let showing = open && items.length > 0;
				if (showing && !element.matches(":popover-open")) element.showPopover();
				if (!showing && element.matches(":popover-open")) element.hidePopover();
				let root = handle.props.editor.root;
				if (showing) {
					root?.setAttribute("aria-controls", id);
					root?.setAttribute("aria-activedescendant", `${id}-${index}`);
				} else {
					root?.removeAttribute("aria-controls");
					root?.removeAttribute("aria-activedescendant");
				}
				void handle.update().then(() => {
					element.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
				});
			},
			{ signal },
		);
	}

	return () => {
		let { suggestions, editor: _editor, children, mix, ...native } = handle.props;
		return (
			<div
				id={id}
				popover="manual"
				role="listbox"
				mix={[
					attrs(native),
					css({
						position: "fixed",
						inset: "auto",
						top: "anchor(bottom)",
						left: "anchor(left)",
						margin: "0.25rem 0 0",
						positionTryFallbacks: "flip-block",
						maxHeight: "min(20rem, 50vh)",
						overflowY: "auto",
						padding: "0.25rem",
						border: "1px solid var(--ui-neutral-border, #d4d4d8)",
						borderRadius: "0.5rem",
						background: "var(--ui-surface-raised, Canvas)",
						color: "inherit",
					}),
					ref(follow),
					mix,
				]}
			>
				{suggestions.items.map((item, index) => (
					<div
						key={index}
						id={`${id}-${index}`}
						role="option"
						aria-selected={index === suggestions.index ? "true" : "false"}
						mix={[
							css({
								padding: "0.375rem 0.5rem",
								borderRadius: "0.375rem",
								cursor: "pointer",
								"&:hover": {
									background: "var(--ui-neutral-bg-tint-hover, #f4f4f5)",
								},
								'&[aria-selected="true"]': {
									background:
										"var(--wysiwyg-option-active-bg, var(--ui-brand-bg-tint-pressed, #dbeafe))",
									color: "var(--wysiwyg-option-active-fg, var(--ui-brand-emphasis, inherit))",
								},
							}),
							on("mousedown", (event) => event.preventDefault()),
							on("click", () => suggestions.pick(index)),
						]}
					>
						{children(item, { active: index === suggestions.index })}
					</div>
				))}
			</div>
		);
	};
}

/** Props for {@link WysiwygSelectionPopover}. */
export interface WysiwygSelectionPopoverProps extends Omit<Props<"div">, "popover"> {
	/** The editor whose selected text the popover floats over. */
	editor: Editor;
}

/**
 * A toolbar floating over selected text, shown while text is selected in the editor and
 * hidden once the selection collapses or focus leaves both. A press inside it keeps the
 * editor's selection, so its buttons run commands on the text, and its fields still take focus.
 *
 * @example <WysiwygSelectionPopover editor={editor} aria-label="Format"><BoldButton /></WysiwygSelectionPopover>
 */
export function WysiwygSelectionPopover(handle: Handle<WysiwygSelectionPopoverProps>) {
	/**
	 * Shows and hides the popover with the selection, and keeps the selection through presses
	 * inside it, for as long as it is mounted.
	 */
	function follow(element: HTMLDivElement, signal: AbortSignal): void {
		let editor = handle.props.editor;
		element.style.setProperty("position-anchor", anchorsOf(editor).selection);
		let sync = (): void => {
			let root = editor.root;
			let active = element.ownerDocument.activeElement;
			let focused = root !== undefined && (root.contains(active) || element.contains(active));
			let showing = focused && !editor.selectedBlocks && !isCollapsed(editor.state.selection);
			let open = element.matches(":popover-open");
			if (showing && !open) element.showPopover();
			if (!showing && open) element.hidePopover();
		};
		editor.addEventListener("select", sync, { signal });
		element.ownerDocument.addEventListener("focusin", sync, { signal });
		element.ownerDocument.addEventListener("focusout", () => queueMicrotask(sync), { signal });
		element.addEventListener("mousedown", keepSelection, { signal });
	}

	/** Keeps the editor's selection through a press on anything but a field. */
	function keepSelection(event: MouseEvent): void {
		let target = event.target as Element | null;
		if (!target?.closest("input, textarea, select, [contenteditable]")) event.preventDefault();
	}

	return () => {
		let { editor: _editor, children, mix, ...native } = handle.props;
		return (
			<div
				popover="manual"
				role="toolbar"
				mix={[
					attrs(native),
					css({
						position: "fixed",
						inset: "auto",
						positionArea: "top",
						margin: "0 0 0.375rem",
						positionTryFallbacks: "flip-block",
						display: "flex",
						gap: "0.125rem",
						padding: "0.25rem",
						border: "1px solid var(--ui-neutral-border, #d4d4d8)",
						borderRadius: "0.5rem",
						background: "var(--ui-surface-raised, Canvas)",
						color: "inherit",
						"&:not(:popover-open)": { display: "none" },
					}),
					ref(follow),
					mix,
				]}
			>
				{children}
			</div>
		);
	};
}

/** Props for {@link WysiwygPeers}. */
export interface WysiwygPeersProps extends Props<"div"> {
	/** The shared document whose other editors to show. */
	sync: Collaboration;
}

/**
 * Everyone else's caret in a shared document, each a line labelled with their name and
 * styled through `--wysiwyg-peer-color` on `[data-peer]`. Their selected text is drawn by
 * the editor as the highlight their presence names.
 *
 * @example <WysiwygPeers sync={sync} />
 */
export function WysiwygPeers(handle: Handle<WysiwygPeersProps>) {
	/** Redraws the carets whenever they may have moved, for as long as it is mounted. */
	function follow(element: HTMLDivElement, signal: AbortSignal): void {
		let { sync } = handle.props;
		let redraw = (): void => void handle.update();
		sync.addEventListener("peers", redraw, { signal });
		sync.editor.addEventListener("change", redraw, { signal });
		sync.editor.addEventListener("select", redraw, { signal });
		let view = element.ownerDocument.defaultView;
		view?.addEventListener("scroll", redraw, { signal, capture: true, passive: true });
		view?.addEventListener("resize", redraw, { signal });
	}

	return () => {
		let { sync, mix, ...native } = handle.props;
		let carets = sync.peers().flatMap((peer) => {
			let rect = sync.editor.rectAt(peer.selection.focus);
			return rect ? [{ peer, rect }] : [];
		});
		return (
			<div
				aria-hidden="true"
				mix={[
					attrs(native),
					ref(follow),
					css({ position: "fixed", inset: 0, pointerEvents: "none", overflow: "clip" }),
					mix,
				]}
			>
				{carets.map(({ peer, rect }) => (
					<span
						key={peer.client}
						data-peer={peer.client}
						style={{ left: `${rect.left}px`, top: `${rect.top}px`, height: `${rect.height}px` }}
						mix={css({
							position: "absolute",
							borderLeft: "2px solid var(--wysiwyg-peer-color, #7c3aed)",
						})}
					>
						{peer.name ? (
							<span
								mix={css({
									position: "absolute",
									bottom: "100%",
									left: "-2px",
									padding: "0 0.25rem",
									borderRadius: "0.25rem 0.25rem 0.25rem 0",
									background: "var(--wysiwyg-peer-color, #7c3aed)",
									color: "white",
									fontSize: "0.75rem",
									lineHeight: 1.4,
									whiteSpace: "nowrap",
								})}
							>
								{peer.name}
							</span>
						) : null}
					</span>
				))}
			</div>
		);
	};
}

/** Props for {@link WysiwygBlockHandle}. */
export interface WysiwygBlockHandleProps extends Omit<Props<"button">, "draggable" | "type"> {
	/** The editor whose blocks the handle grabs. */
	editor: Editor;
}

/**
 * A grip beside the block under the pointer: a click selects the block, and dragging moves
 * it, or every selected block when it is one of them. Give it `popovertarget` to open a
 * "turn into" menu, whose commands then apply to the selected blocks.
 *
 * @example <WysiwygBlockHandle editor={editor} aria-label="Drag to move" popovertarget="block-menu">⠿</WysiwygBlockHandle>
 */
export function WysiwygBlockHandle(handle: Handle<WysiwygBlockHandleProps>) {
	/**
	 * Shows the handle beside the hovered block and hides it once the pointer has left both,
	 * and starts a drag from it, for as long as it is mounted.
	 */
	function follow(element: HTMLButtonElement, signal: AbortSignal): void {
		let editor = handle.props.editor;
		let hover = blockHoverOf(editor);
		element.style.setProperty("position-anchor", anchorsOf(editor).block);
		let show = () => (element.hidden = hover.index === undefined);
		hover.addEventListener("change", show, { signal });
		element.addEventListener("dragstart", dragStart, { signal });
		element.addEventListener("dragend", () => (DRAGGING.value = undefined), { signal });
		show();
	}

	/** @returns The blocks the handle acts on: the selection when the hovered block is in it */
	function rangeOf(editor: Editor): { from: number; to: number } | undefined {
		let index = blockHoverOf(editor).index;
		if (index === undefined) return undefined;
		let selected = editor.selectedBlocks;
		if (selected && index >= selected.from && index <= selected.to) return selected;
		return { from: index, to: index };
	}

	/** Selects the blocks the handle acts on. */
	function select(): void {
		let editor = handle.props.editor;
		let range = rangeOf(editor);
		if (range) editor.selectBlocks(range.from, range.to);
	}

	/** Starts dragging the blocks, carrying them as the clipboard does for a drop elsewhere. */
	function dragStart(event: DragEvent): void {
		let editor = handle.props.editor;
		let range = rangeOf(editor);
		if (!editor.editable) return event.preventDefault();
		if (!range || !event.dataTransfer) return;
		editor.selectBlocks(range.from, range.to);
		DRAGGING.value = { editor, range };
		event.dataTransfer.effectAllowed = "move";
		editor.writeClipboard(event.dataTransfer, range);
		let first = editor.root?.children[range.from];
		if (first) event.dataTransfer.setDragImage(first, 0, 0);
	}

	return () => {
		let { editor: _editor, children, mix, ...native } = handle.props;
		return (
			<button
				type="button"
				draggable="true"
				data-wysiwyg-handle=""
				mix={[
					attrs(native),
					css({
						position: "fixed",
						inset: "auto",
						top: "anchor(top)",
						right: "anchor(left)",
						margin: "0 0.25rem 0 0",
						display: "grid",
						placeItems: "center",
						minWidth: "1.5rem",
						height: "1.5rem",
						padding: 0,
						border: "none",
						borderRadius: "0.25rem",
						background: "transparent",
						color: "var(--ui-neutral-fg-muted, #71717a)",
						cursor: "grab",
						"&[hidden]": { display: "none" },
						"&:hover": { background: "var(--ui-neutral-bg-tint-hover, #f4f4f5)" },
					}),
					ref(follow),
					on("pointerenter", () => blockHoverOf(handle.props.editor).stay()),
					on("pointerleave", () => blockHoverOf(handle.props.editor).hideSoon()),
					on("click", select),
					mix,
				]}
			>
				{children}
			</button>
		);
	};
}

/** Positions `anchor` over `box`, both measured in the viewport, inside `frame`. */
function place(anchor: HTMLElement | undefined, box: DOMRect | undefined, frame: DOMRect): void {
	if (!anchor || !box) return;
	anchor.style.left = `${box.left - frame.left}px`;
	anchor.style.top = `${box.top - frame.top}px`;
	anchor.style.width = `${Math.max(box.width, 1)}px`;
	anchor.style.height = `${box.height}px`;
}

/** Draws each island as its own Remix root, torn down when the island leaves the document. */
function islandRenderer(
	markdown: Markdown.Options | undefined,
	components: Record<string, MarkdownComponent> | undefined,
): IslandRenderer {
	return (node, element, replace) => {
		let root = createRoot(element);
		if (node.type === "tag" && replace) {
			element.addEventListener("wysiwyg:island", (event) => replace(event.node));
			root.render(<TagIsland node={node} markdown={markdown} components={components} />);
		} else {
			if (node.type === "tag" && components?.[node.name])
				element.setAttribute("data-component", "");
			root.render(<>{toRemix(node, { components }) ?? null}</>);
		}
		return () => root.dispose();
	};
}

/** Dispatched by a tag island when its attributes or content change, carrying the edited tag. */
class IslandChangeEvent extends Event {
	readonly node: Markdown.Tag;

	/** @param node - The tag with its new attributes and content */
	constructor(node: Markdown.Tag) {
		super("wysiwyg:island", { bubbles: true });
		this.node = node;
	}
}

/** Dispatched by a tag's header when one of its attribute fields changes. */
class TagAttributeEvent extends Event {
	readonly name: string;
	readonly value: Markdown.AttributeValue;

	/**
	 * @param name - The attribute's name
	 * @param value - Its new value, typed as the attribute was
	 */
	constructor(name: string, value: Markdown.AttributeValue) {
		super("wysiwyg:attribute", { bubbles: true });
		this.name = name;
		this.value = value;
	}
}

declare global {
	interface HTMLElementEventMap {
		"wysiwyg:island": IslandChangeEvent;
		"wysiwyg:attribute": TagAttributeEvent;
	}
}

/** How a tag is framed while it is edited, so its edges and name stay visible. */
const TAG_FRAME = {
	padding: "0.5rem 0.75rem",
	border: "1px dashed var(--ui-neutral-border-strong, #a1a1aa)",
	borderRadius: "0.375rem",
	userSelect: "text",
} as const;

/** Props for {@link TagHeader}. */
interface TagHeaderProps extends Props<"header"> {
	node: Markdown.Tag;
}

/** A tag's name and a field for each of its attributes, each change dispatched as `wysiwyg:attribute`. */
function TagHeader(handle: Handle<TagHeaderProps>) {
	return () => {
		let { node, mix, ...native } = handle.props;
		return (
			<header
				mix={[
					attrs(native),
					css({
						display: "flex",
						flexWrap: "wrap",
						alignItems: "center",
						gap: "0.5rem",
						marginBottom: "0.5rem",
						fontSize: "0.85em",
					}),
					mix,
				]}
			>
				<code>{`<${node.name}>`}</code>
				{Object.entries(node.attributes).map(([key, value]) => (
					<span
						key={key}
						mix={on("change", (event) => {
							let next = readField(event.currentTarget, value);
							if (next === undefined) return;
							event.currentTarget.dispatchEvent(new TagAttributeEvent(key, next));
						})}
					>
						<AttributeField name={key} value={value} />
					</span>
				))}
			</header>
		);
	};
}

/** Props a component drawn by {@link remixView} receives. */
export interface WysiwygViewProps<Node extends Markdown.Block = Markdown.Block> {
	/** The node drawn, new on every edit inside it. */
	node: Node;
	/** Writes an edited node in its place, as a field changing one of its attributes does. */
	replace: (node: Node) => void;
}

/**
 * Draws a node with a Remix component. Render {@link WysiwygContent} where the node's blocks
 * go, and they stay editable in the editor's own selection and undo; without it the node is
 * drawn whole. The component keeps its state while the text inside it changes.
 *
 * @example new Editor(doc, { extensions: [...defaultExtensions(), { views: { callout: remixView(Callout) } }] })
 */
export function remixView<Node extends Markdown.Block>(
	Component: (handle: Handle<WysiwygViewProps<Node>>) => () => RemixNode,
): NodeViewFactory {
	return (node, context) => {
		let dom = document.createElement("div");
		let root = createRoot(dom);
		let draw = (next: Markdown.Block): void => {
			root.render(<Component node={next as Node} replace={context.replace} />);
			root.flush();
		};
		draw(node);
		let content = dom.querySelector<HTMLElement>("[data-wysiwyg-content]") ?? undefined;
		return {
			dom,
			content,
			update(next) {
				if (viewKey(next) !== viewKey(node)) return false;
				draw(next);
				return true;
			},
			destroy: () => root.dispose(),
		};
	};
}

/** Where a view drawn by {@link remixView} holds its node's editable blocks. */
export function WysiwygContent(handle: Handle<Props<"div">>) {
	return () => {
		let { mix, ...native } = handle.props;
		return <div data-wysiwyg-content="" mix={[attrs(native), mix]} />;
	};
}

/** A tag holding blocks, edited in place: its name and attribute fields above its blocks. */
function TagFrame(handle: Handle<WysiwygViewProps<Markdown.Tag>>) {
	return () => {
		let { node, replace } = handle.props;
		return (
			<section aria-label={node.name} data-tag={node.name} mix={css(TAG_FRAME)}>
				<TagHeader
					node={node}
					mix={on("wysiwyg:attribute", (event) =>
						replace({ ...node, attributes: { ...node.attributes, [event.name]: event.value } }),
					)}
				/>
				<WysiwygContent />
			</section>
		);
	};
}

/** Draws every tag that holds blocks in a {@link TagFrame}. */
const TAG_FRAME_VIEW = remixView(TagFrame);

/** Props for {@link TagIsland}. */
interface TagIslandProps {
	node: Markdown.Tag;
	markdown?: Markdown.Options;
	components?: Record<string, MarkdownComponent>;
}

/**
 * A registered tag as an island: its name, a field for each attribute it holds as plain
 * text, a number or a flag, and an editor of its own over its content. Each change is
 * dispatched as the whole edited tag.
 */
function TagIsland(handle: Handle<TagIslandProps>) {
	let current = handle.props.node;
	let inline = current.children.length > 0 && isInline(current.children[0] as Markdown.Node);
	let content = new Editor(contentOf(current, inline), { markdown: handle.props.markdown });

	/** Writes the content editor's edits back into the tag while the island is mounted. */
	function follow(element: HTMLElement, signal: AbortSignal): void {
		content.addEventListener(
			"change",
			(event) => {
				let blocks = event.document.children;
				let children = inline
					? blocks.flatMap((block) => (block.type === "paragraph" ? block.children : []))
					: blocks;
				emit(element, { ...current, children });
			},
			{ signal },
		);
	}

	/** Replaces the tag with `next` and tells the editor around the island. */
	function emit(target: EventTarget, next: Markdown.Tag): void {
		current = next;
		target.dispatchEvent(new IslandChangeEvent(next));
	}

	return () => {
		let node = handle.props.node;
		return (
			<section aria-label={node.name} data-tag={node.name} mix={[ref(follow), css(TAG_FRAME)]}>
				<TagHeader
					node={node}
					mix={on("wysiwyg:attribute", (event) =>
						emit(event.currentTarget, {
							...current,
							attributes: { ...current.attributes, [event.name]: event.value },
						}),
					)}
				/>
				<WysiwygEditor
					editor={content}
					components={handle.props.components}
					aria-label={`${node.name} content`}
				/>
			</section>
		);
	};
}

/** @returns A tag's content as a document of its own, inline content wrapped in one paragraph */
function contentOf(node: Markdown.Tag, inline: boolean): Markdown.Document {
	let children: Markdown.Block[] = inline
		? [
				{
					type: "paragraph",
					attributes: {},
					children: node.children as Markdown.Inline[],
					position: NO_POSITION,
				},
			]
		: (node.children as Markdown.Block[]);
	return { type: "document", children, position: NO_POSITION };
}

/** @returns Whether a tag's first child says it holds inline content */
function isInline(node: Markdown.Node): boolean {
	return ![
		"paragraph",
		"heading",
		"code",
		"list",
		"blockquote",
		"alert",
		"table",
		"thematicBreak",
		"html",
		"tag",
		"element",
		"comment",
		"footnoteDefinition",
	].includes(node.type);
}

/** Props for {@link AttributeField}. */
interface AttributeFieldProps {
	name: string;
	value: Markdown.AttributeValue;
}

/**
 * One attribute as a labelled field: text, number or checkbox by the value's type. A value
 * the editor cannot round-trip through a field, such as a variable, is shown read-only.
 */
function AttributeField(handle: Handle<AttributeFieldProps>) {
	return () => {
		let { name, value } = handle.props;
		let label = css({ display: "inline-flex", alignItems: "center", gap: "0.25rem" });
		if (typeof value === "boolean") {
			return (
				<label mix={label}>
					<input type="checkbox" checked={value} aria-label={name} />
					{name}
				</label>
			);
		}
		if (typeof value === "number") {
			return (
				<label mix={label}>
					{name}
					<input type="number" value={String(value)} aria-label={name} />
				</label>
			);
		}
		if (typeof value === "string") {
			return (
				<label mix={label}>
					{name}
					<input
						type="text"
						value={value}
						aria-label={name}
						size={Math.max(4, Math.min(24, value.length + 1))}
					/>
				</label>
			);
		}
		return <span mix={label}>{`${name}: ${JSON.stringify(value)}`}</span>;
	};
}

/** @returns The value a field now holds, typed as the attribute was, or `undefined` for a read-only one */
function readField(
	label: HTMLElement,
	previous: Markdown.AttributeValue,
): Markdown.AttributeValue | undefined {
	let input = label.querySelector("input");
	if (!input) return undefined;
	if (typeof previous === "boolean") return input.checked;
	if (typeof previous === "number") return input.valueAsNumber;
	return input.value;
}

export { anchorsOf } from "./anchors.js";
export type { AnchorNames } from "./anchors.js";
