/**
 * The editor as a Remix component: a `contenteditable` area drawn from a Markdown document,
 * registered tags as islands with their own attribute fields and content editor, and a
 * hidden field carrying the Markdown when the editor sits in a form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props } from "@remix-run/component";
import type { MarkdownComponent } from "@sdxc/markdown/remix";

import { attrs, createRoot, css, on, ref } from "@remix-run/component";
import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";

import type { IslandRenderer } from "./lib/dom.js";
import type { EditorState } from "./lib/state.js";

import { Editor } from "./lib/editor.js";
import { NO_POSITION } from "./lib/tree.js";

/** Dispatched from the drawn element after an edit, so a Remix ancestor listens with `on()`. */
export class WysiwygChangeEvent extends Event {
	readonly document: Markdown.Document;

	/** @param document - The document the edit produced */
	constructor(document: Markdown.Document) {
		super("wysiwyg:change", { bubbles: true });
		this.document = document;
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
	/** Submits the document as Markdown under this name when the editor sits in a form. */
	name?: string;
}

/**
 * Draws an {@link Editor} as a `contenteditable` area and attaches it while mounted. With a
 * `name` it posts the document as Markdown from a hidden field, and a form reset puts back
 * the document it mounted with. `aria-placeholder` shows while empty; `--wysiwyg-*` restyle it.
 *
 * @example let editor = new Editor(document); <WysiwygEditor editor={editor} name="body" />
 */
export function WysiwygEditor(handle: Handle<WysiwygEditorProps>) {
	let hidden: HTMLInputElement | undefined;
	let start = handle.props.editor.state;
	let startMarkdown = markdownOf(start.document);

	/** Attaches the editor to its element for as long as the element is mounted. */
	function mount(node: HTMLDivElement, signal: AbortSignal): void {
		let editor = handle.props.editor;
		let options = editor.options;
		editor.attach(node, {
			islands: islandRenderer(options.markdown, handle.props.components),
			signal,
		});
		editor.addEventListener(
			"change",
			(event) => {
				writeHidden(event.document);
				node.dispatchEvent(new WysiwygChangeEvent(event.document));
			},
			{ signal },
		);
		editor.addEventListener(
			"select",
			(event) => node.dispatchEvent(new WysiwygSelectEvent(event.state)),
			{ signal },
		);
		node
			.closest("form")
			?.addEventListener("reset", () => editor.run(() => start, "reset"), { signal });
	}

	/**
	 * Keeps the hidden field holding the document as Markdown and fires `input` from it when
	 * that changes, so whatever watches the form for edits sees the editor's as a field's.
	 */
	function writeHidden(document: Markdown.Document): void {
		if (!hidden) return;
		let written = markdownOf(document);
		if (written === undefined || written === hidden.value) return;
		hidden.value = written;
		hidden.dispatchEvent(new Event("input", { bubbles: true }));
	}

	return () => {
		let { editor: _editor, components: _components, name, mix, ...native } = handle.props;
		return (
			<div mix={css({ display: "grid" })}>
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
							"& p": { margin: "0 0 0.75rem" },
							"& li > p": { margin: 0 },
							"& :is(ul, ol)": { margin: "0 0 0.75rem", paddingLeft: "1.5rem" },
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
							"& span[data-island]": {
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
						defaultValue={startMarkdown}
						mix={ref((node) => (hidden = node))}
					/>
				) : null}
			</div>
		);
	};
}

/** @returns The document as Markdown, or `undefined` when it holds a node Markdown cannot write */
function markdownOf(document: Markdown.Document): string | undefined {
	let written = Markdown.stringify(document);
	return written.status === "success" ? written.data : undefined;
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

declare global {
	interface HTMLElementEventMap {
		"wysiwyg:island": IslandChangeEvent;
	}
}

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
			<section
				aria-label={node.name}
				data-tag={node.name}
				mix={[
					ref(follow),
					css({
						padding: "0.5rem 0.75rem",
						border: "1px dashed var(--ui-neutral-border-strong, #a1a1aa)",
						borderRadius: "0.375rem",
						userSelect: "text",
					}),
				]}
			>
				<header
					mix={css({
						display: "flex",
						flexWrap: "wrap",
						alignItems: "center",
						gap: "0.5rem",
						marginBottom: "0.5rem",
						fontSize: "0.85em",
					})}
				>
					<code>{`<${node.name}>`}</code>
					{Object.entries(node.attributes).map(([key, value]) => (
						<span
							key={key}
							mix={on("change", (event) => {
								let target = event.currentTarget;
								let next = readField(target, value);
								if (next === undefined) return;
								emit(target, { ...current, attributes: { ...current.attributes, [key]: next } });
							})}
						>
							<AttributeField name={key} value={value} />
						</span>
					))}
				</header>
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
