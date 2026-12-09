/**
 * Client island: Inkwell's writing column as a rich-text editor over the post's Markdown,
 * under a formatting toolbar that pins below the editor bar. Every edit rewrites the field
 * the form submits as `body`; the toolbar reflects the formatting where the caret sits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EditorState, MarkType, SlashCommand } from "@sdxc/wysiwyg";
import type { Handle, RemixNode } from "remix/component";

import {
	BoldIcon,
	CodeIcon,
	Heading2Icon,
	Heading3Icon,
	ItalicIcon,
	Link2OffIcon,
	LinkIcon,
	ListIcon,
	ListOrderedIcon,
	ListTodoIcon,
	Redo2Icon,
	SquareCodeIcon,
	StrikethroughIcon,
	TextQuoteIcon,
	Undo2Icon,
} from "@sdxc/icons";
import { Markdown } from "@sdxc/markdown";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { font } from "@sdxc/u/typography";
import { Button, Popover, Separator, ToggleButton } from "@sdxc/ui";
import { Toolbar } from "@sdxc/ui/app/toolbar";
import {
	blockTypeAt,
	defaultExtensions,
	Editor,
	hasMark,
	listKindAt,
	setBlockType,
	setLink,
	slashCommands,
	toggleBlockquote,
	toggleList,
	toggleMark,
} from "@sdxc/wysiwyg";
import { markdownClipboard } from "@sdxc/wysiwyg/markdown-clipboard";
import { WysiwygEditor, WysiwygSuggestions } from "@sdxc/wysiwyg/ui";
import { clientEntry, on, ref } from "remix/component";

/** Props must be a `type` rather than an `interface` to satisfy `SerializableProps`. */
type BodyEditorProps = {
	/** The field the Markdown submits under. */
	name: string;
	/** The post's body as Markdown; empty for a new post. */
	markdown: string;
	"aria-label": string;
	/** What the empty column says, as a textarea's placeholder would. */
	placeholder: string;
};

/** The position a hand-built document carries, which nothing reads back. */
const EMPTY_POSITION: Markdown.Position = {
	start: { line: 1, column: 1, offset: 0 },
	end: { line: 1, column: 1, offset: 0 },
};

/**
 * The raised surface the toolbar and the link popover float on, painted as an image so it
 * covers their tinted background and the column scrolling beneath stays out of sight.
 */
const SURFACE = "linear-gradient(var(--ui-surface-raised), var(--ui-surface-raised))";

/** The link popover's id, which its toolbar button toggles. */
const LINK_POPOVER_ID = "inkwell-link";

/** The inline marks the toolbar toggles, with their buttons' names, glyphs and shortcuts. */
const MARKS = [
	{ type: "strong", label: "Bold", keys: "⌘B", Icon: BoldIcon },
	{ type: "emphasis", label: "Italic", keys: "⌘I", Icon: ItalicIcon },
	{ type: "strikethrough", label: "Strikethrough", keys: "⌘⇧X", Icon: StrikethroughIcon },
	{ type: "code", label: "Code", keys: "⌘E", Icon: CodeIcon },
] as const satisfies ReadonlyArray<{
	type: Exclude<MarkType, "link">;
	label: string;
	keys: string;
	Icon: unknown;
}>;

/** @returns The body's tree, or an empty document for a body Markdown cannot read */
function documentOf(source: string): Markdown.Document {
	let parsed = Markdown.parse(source);
	if (parsed.status === "success") return parsed.data.document;
	return { type: "document", children: [], position: EMPTY_POSITION };
}

/** @returns Whether the caret's textblock sits inside a quote */
function inQuote(state: EditorState): boolean {
	let node: Markdown.Node = state.document;
	for (let index of state.selection.focus.path) {
		if (!("children" in node)) return false;
		node = node.children[index] as Markdown.Node;
		if (node.type === "blockquote") return true;
	}
	return false;
}

/**
 * Keeps a toolbar button's press from taking focus, so the editor's selection is the one the
 * command reads and the caret stays where the writer left it.
 */
function keepFocus() {
	return on<HTMLButtonElement, "mousedown">("mousedown", (event) => event.preventDefault());
}

/**
 * The post's body in the serif reading face, borderless so it reads as the page it will
 * become, with bold, italic, links, headings, lists, quotes and code one click away.
 */
export const BodyEditor = clientEntry(
	import.meta.url,
	function BodyEditor(handle: Handle<BodyEditorProps>) {
		let slash = slashCommands();
		let editor = new Editor(documentOf(handle.props.markdown), {
			extensions: [...defaultExtensions(), slash, markdownClipboard()],
		});
		let state = editor.state;
		let linkField: HTMLInputElement | undefined;

		/** Redraws the toolbar as the selection moves, for as long as the island is mounted. */
		function follow(_node: HTMLElement, signal: AbortSignal): void {
			editor.addEventListener(
				"select",
				(event) => {
					state = event.state;
					void handle.update();
				},
				{ signal },
			);
		}

		/** Runs a formatting command on the editor and returns focus to it. */
		function run(command: (state: EditorState) => EditorState): void {
			editor.run(command, "format");
		}

		/** Links the selection to the address typed into the popover, then closes it. */
		function applyLink(): void {
			let href = linkField?.value.trim() ?? "";
			linkField?.closest<HTMLElement>("[popover]")?.hidePopover();
			run((current) => setLink(current, href === "" ? null : href));
		}

		/**
		 * Fills the link field with the address of the link at the selection, or clears it for a
		 * new link, then focuses it; the selection is still the editor's when the popover opens.
		 */
		function openLink(): void {
			if (!linkField) return;
			let node = getSelection()?.focusNode;
			let element = node instanceof Element ? node : node?.parentElement;
			let anchor = editor.root?.contains(element ?? null) ? element?.closest("a[href]") : null;
			linkField.value = anchor?.getAttribute("href") ?? "";
			linkField.focus();
		}

		/** Toggles a heading level, turning the block back into a paragraph when it is that level already. */
		function toggleHeading(level: 2 | 3): void {
			run((current) => {
				let block = blockTypeAt(current);
				let same = block.type === "heading" && block.level === level;
				return setBlockType(current, same ? { type: "paragraph" } : { type: "heading", level });
			});
		}

		return () => {
			let block = blockTypeAt(state);
			let list = listKindAt(state.document, state.selection.focus.path);
			let linked = hasMark(state, "link");
			let heading = (level: number) => block.type === "heading" && block.level === level;

			return (
				<div mix={[vstack({ gap: 3, align: "stretch" }), ref(follow)]}>
					<div
						mix={[
							raw({
								position: "sticky",
								insetBlockStart:
									"calc(var(--ui-app-sticky-top, 0px) + var(--ui-app-header-height, 3.5rem) + 0.75rem)",
								zIndex: 5,
								alignSelf: "start",
							}),
							media("(scripting: none)", raw({ display: "none" })),
						]}
					>
						<Toolbar
							aria-label="Formatting"
							mix={[
								raw({
									flexWrap: "wrap",
									gap: "0.125rem",
									paddingBlock: "0.25rem",
									paddingInline: "0.25rem",
									backgroundImage: SURFACE,
									boxShadow: "0 12px 32px -12px rgb(0 0 0 / 0.5)",
									"--ui-button-icon-size-md": "2.25rem",
								}),
							]}
						>
							{MARKS.map((mark) => (
								<FormatToggle
									label={mark.label}
									keys={mark.keys}
									pressed={hasMark(state, mark.type)}
									press={() => run((current) => toggleMark(current, mark.type))}
								>
									<mark.Icon size={16} aria-hidden="true" />
								</FormatToggle>
							))}
							<ToggleButton
								type="button"
								variant="ghost"
								size="md"
								aria-label="Link"
								title="Link"
								aria-pressed={linked}
								popovertarget={LINK_POPOVER_ID}
								mix={[keepFocus()]}
							>
								<LinkIcon size={16} aria-hidden="true" />
							</ToggleButton>
							<Separator aria-orientation="vertical" mix={[raw({ blockSize: "1.25rem" })]} />
							<FormatToggle label="Heading" pressed={heading(2)} press={() => toggleHeading(2)}>
								<Heading2Icon size={16} aria-hidden="true" />
							</FormatToggle>
							<FormatToggle label="Subheading" pressed={heading(3)} press={() => toggleHeading(3)}>
								<Heading3Icon size={16} aria-hidden="true" />
							</FormatToggle>
							<FormatToggle
								label="Quote"
								pressed={inQuote(state)}
								press={() => run(toggleBlockquote)}
							>
								<TextQuoteIcon size={16} aria-hidden="true" />
							</FormatToggle>
							<FormatToggle
								label="Code block"
								pressed={block.type === "code"}
								press={() =>
									run((current) =>
										setBlockType(
											current,
											blockTypeAt(current).type === "code"
												? { type: "paragraph" }
												: { type: "code" },
										),
									)
								}
							>
								<SquareCodeIcon size={16} aria-hidden="true" />
							</FormatToggle>
							<Separator aria-orientation="vertical" mix={[raw({ blockSize: "1.25rem" })]} />
							<FormatToggle
								label="Bulleted list"
								pressed={list === "bullet"}
								press={() => run((current) => toggleList(current, "bullet"))}
							>
								<ListIcon size={16} aria-hidden="true" />
							</FormatToggle>
							<FormatToggle
								label="Numbered list"
								pressed={list === "ordered"}
								press={() => run((current) => toggleList(current, "ordered"))}
							>
								<ListOrderedIcon size={16} aria-hidden="true" />
							</FormatToggle>
							<FormatToggle
								label="Checklist"
								pressed={list === "task"}
								press={() => run((current) => toggleList(current, "task"))}
							>
								<ListTodoIcon size={16} aria-hidden="true" />
							</FormatToggle>
							<Separator aria-orientation="vertical" mix={[raw({ blockSize: "1.25rem" })]} />
							<HistoryButton label="Undo" keys="⌘Z" press={() => editor.undo()}>
								<Undo2Icon size={16} aria-hidden="true" />
							</HistoryButton>
							<HistoryButton label="Redo" keys="⌘⇧Z" press={() => editor.redo()}>
								<Redo2Icon size={16} aria-hidden="true" />
							</HistoryButton>
						</Toolbar>
						<Popover
							id={LINK_POPOVER_ID}
							placement="bottom-start"
							aria-label="Link"
							mix={[
								hstack({ gap: 1, align: "center" }),
								raw({
									inlineSize: "min(24rem, calc(100vw - 2rem))",
									padding: "0.25rem 0.25rem 0.25rem 0.75rem",
									backgroundImage: SURFACE,
									"--ui-popover-offset": "1.125rem",
								}),
								on<HTMLDivElement, "toggle">("toggle", (event) => {
									if (event.newState === "open") openLink();
								}),
							]}
						>
							<LinkIcon
								size={16}
								aria-hidden="true"
								mix={[fg("neutral.muted"), raw({ flexShrink: "0" })]}
							/>
							<input
								type="url"
								aria-label="Link address"
								placeholder="Paste or type a link"
								autoComplete="off"
								mix={[
									fg("neutral.emphasis"),
									raw({
										flex: "1",
										minInlineSize: "0",
										border: "none",
										background: "transparent",
										outline: "none",
										font: "inherit",
										fontSize: "0.875rem",
										paddingBlock: "0.5rem",
									}),
									ref((node: HTMLInputElement) => (linkField = node)),
									on<HTMLInputElement, "keydown">("keydown", (event) => {
										if (event.key !== "Enter") return;
										event.preventDefault();
										applyLink();
									}),
								]}
							/>
							{linked ? (
								<Button
									type="button"
									variant="ghost"
									color="neutral"
									size="sm"
									aria-label="Remove link"
									title="Remove link"
									mix={[
										on<HTMLButtonElement, "click">("click", (event) => {
											event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
											run((current) => setLink(current, null));
										}),
									]}
								>
									<Link2OffIcon size={16} aria-hidden="true" />
								</Button>
							) : null}
							<Button type="button" color="brand" size="sm" mix={[on("click", () => applyLink())]}>
								Apply
							</Button>
						</Popover>
					</div>
					<WysiwygEditor
						editor={editor}
						name={handle.props.name}
						aria-label={handle.props["aria-label"]}
						aria-placeholder={handle.props.placeholder}
						mix={[
							font("serif"),
							fg("neutral.emphasis"),
							raw({
								"--wysiwyg-border": "none",
								"--wysiwyg-padding": "0",
								"--wysiwyg-radius": "0",
								"--wysiwyg-min-height": "16rem",
								"--wysiwyg-line-height": "1.7",
								"--wysiwyg-focus-ring": "none",
								fontSize: "1.1875rem",
							}),
						]}
					/>
					<WysiwygSuggestions
						suggestions={slash}
						editor={editor}
						aria-label="Insert block"
						mix={[
							raw({
								minWidth: "13rem",
								backgroundImage: SURFACE,
								boxShadow: "0 12px 32px -12px rgb(0 0 0 / 0.5)",
								fontSize: "0.875rem",
							}),
						]}
					>
						{(command: SlashCommand) => command.label}
					</WysiwygSuggestions>
				</div>
			);
		};
	},
);

/** Props accepted by {@link FormatToggle}. */
interface FormatToggleProps {
	label: string;
	/** The shortcut the tooltip names, when the editor binds one. */
	keys?: string;
	/** Whether the formatting applies where the caret sits. */
	pressed: boolean;
	press: () => void;
	children: RemixNode;
}

/** A formatting button that shows as pressed while its formatting applies at the caret. */
function FormatToggle(handle: Handle<FormatToggleProps>) {
	return () => {
		let { label, keys, pressed, press, children } = handle.props;
		return (
			<ToggleButton
				type="button"
				variant="ghost"
				size="md"
				aria-label={label}
				title={keys ? `${label} (${keys})` : label}
				aria-pressed={pressed}
				mix={[keepFocus(), on("click", press)]}
			>
				{children}
			</ToggleButton>
		);
	};
}

/** Props accepted by {@link HistoryButton}. */
interface HistoryButtonProps {
	label: string;
	keys: string;
	press: () => void;
	children: RemixNode;
}

/** An undo or redo button, which acts on the editor's history and holds no state of its own. */
function HistoryButton(handle: Handle<HistoryButtonProps>) {
	return () => {
		let { label, keys, press, children } = handle.props;
		return (
			<Button
				type="button"
				variant="ghost"
				color="neutral"
				size="md"
				aria-label={label}
				title={`${label} (${keys})`}
				mix={[keepFocus(), on("click", press)]}
			>
				{children}
			</Button>
		);
	};
}
