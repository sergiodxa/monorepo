/**
 * Client island: a CMS post body as a rich-text editor. It opens on the document the server
 * parsed from the stored Markdown, draws code blocks as a post shows them, offers a formatting
 * toolbar, a `/` block menu and `:` emoji suggestions, and posts the edited document as JSON
 * under `name`, which the server checks and writes back as Markdown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { UnicodeEmoji } from "@sdxc/emoji";
import type { Markdown } from "@sdxc/markdown";
import type { EditorState, MarkType, SlashCommand, SuggestRange } from "@sdxc/wysiwyg";
import type { CodeTokenizer } from "@sdxc/wysiwyg/blocks";
import type { Handle, RemixNode } from "remix/component";

import { isUnicodeEmoji, preferredName, searchEmojis, SUGGEST_MIN_CHARS } from "@sdxc/emoji";
import { emojis } from "@sdxc/emoji/catalog";
import {
	BoldIcon,
	CodeIcon,
	Heading2Icon,
	Heading3Icon,
	ImageIcon,
	ItalicIcon,
	Link2OffIcon,
	LinkIcon,
	ListIcon,
	ListOrderedIcon,
	SquareCodeIcon,
	StrikethroughIcon,
	TextQuoteIcon,
} from "@sdxc/icons";
import { bg, border, borderEdge, fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { raw, vars } from "@sdxc/u/general";
import { flexWrap, hstack, insTop, shrink, sticky, vstack } from "@sdxc/u/layout";
import { bs, is, m, mbe, mi, minBs, minIs, p, pb, pi } from "@sdxc/u/size";
import { z } from "@sdxc/u/stacking";
import { aria, disabled, focusVisible, hover, when } from "@sdxc/u/state";
import { font, text, textDecoration, weight } from "@sdxc/u/typography";
import { Button, Input, Popover, ToggleButton } from "@sdxc/ui";
import { codeBlockText } from "@sdxc/ui/styles";
import {
	blockTypeAt,
	defaultExtensions,
	defaultSlashCommands,
	deleteBetween,
	Editor,
	hasMark,
	insertBlock,
	insertText,
	listKindAt,
	setBlockType,
	setLink,
	slashCommands,
	Suggestions,
	toggleBlockquote,
	toggleList,
	toggleMark,
} from "@sdxc/wysiwyg";
import { codeBlocks } from "@sdxc/wysiwyg/blocks";
import { WysiwygEditor, WysiwygSuggestions } from "@sdxc/wysiwyg/ui";
import { clientEntry, on, ref } from "remix/component";

import { CODE_LANGUAGES } from "~/config/code-languages";

/** Serializable props for {@link CmsBodyEditor} and {@link BodyEditor}. */
type BodyEditorProps = {
	/** The form field the body's document posts under, as JSON. */
	name: string;
	label: string;
	placeholder: string;
	/**
	 * The stored body as the server parsed it, as JSON without source positions: the editor
	 * opens on this tree, so the browser never parses Markdown on load.
	 */
	document: string;
	/** How tall the empty editor stands; a long post gets room to start, a note less. */
	minHeight?: string;
	/** Ids of the text that describes the body, such as a count or an error. */
	describedBy?: string;
	invalid?: boolean;
};

/** The position a hand-built node carries; the stringifier never reads it. */
const NO_POSITION: Markdown.Position = {
	start: { line: 1, column: 1, offset: 0 },
	end: { line: 1, column: 1, offset: 0 },
};

/** The inline marks the toolbar toggles, in order, with each button's name and glyph. */
const MARKS = [
	{ type: "strong", label: "Bold", Icon: BoldIcon },
	{ type: "emphasis", label: "Italic", Icon: ItalicIcon },
	{ type: "strikethrough", label: "Strikethrough", Icon: StrikethroughIcon },
	{ type: "code", label: "Inline code", Icon: CodeIcon },
] as const satisfies ReadonlyArray<{
	type: Exclude<MarkType, "link">;
	label: string;
	Icon: unknown;
}>;

/**
 * Loads the lexer that colors code blocks while they are edited, in a chunk of its own the
 * first time a body holds one, so a body without code never downloads it.
 */
async function loadTokenizer(): Promise<CodeTokenizer> {
	let { tokenize } = await import("@sdxc/highlight");
	return tokenize;
}

/** The ids of the toolbar's popovers; one editor sits on a page, so they are fixed. */
const LINK_POPOVER = "cms-body-link";
const IMAGE_POPOVER = "cms-body-image";

/**
 * The tree the server sent. The writing column only ever passes its own parse, so a value of
 * any other shape opens as an empty body.
 */
function documentOf(json: string): Markdown.Document {
	let value: unknown = JSON.parse(json);
	if (isDocument(value)) return value;
	return { type: "document", children: [], position: NO_POSITION };
}

/** @returns Whether `value` has a document's shape: its type and a list of blocks */
function isDocument(value: unknown): value is Markdown.Document {
	if (typeof value !== "object" || value === null) return false;
	return (
		"type" in value &&
		value.type === "document" &&
		"children" in value &&
		Array.isArray(value.children)
	);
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

/** @returns Whether the caret's textblock is a heading of `level` */
function isHeading(state: EditorState, level: 2 | 3): boolean {
	let type = blockTypeAt(state);
	return type?.type === "heading" && type.level === level;
}

/** Turns the caret's blocks into a heading of `level`, or back into text when they are one. */
function toggleHeading(level: 2 | 3) {
	return (state: EditorState) =>
		setBlockType(
			state,
			isHeading(state, level) ? { type: "paragraph" } : { type: "heading", level },
		);
}

/** Turns the caret's blocks into a code block, or back into text when they are one. */
function toggleCodeBlock(state: EditorState): EditorState {
	let code = blockTypeAt(state)?.type === "code";
	return setBlockType(state, code ? { type: "paragraph" } : { type: "code" });
}

/**
 * Puts an image on a line of its own after the caret's block, written as `![alt](src)`. The
 * alt text is what a screen reader and the feeds read in place of the picture.
 */
function insertImage(state: EditorState, src: string, alt: string): EditorState {
	let image: Markdown.Image = {
		type: "image",
		src,
		children: alt === "" ? [] : [{ type: "text", value: alt, position: NO_POSITION }],
		position: NO_POSITION,
	};
	return insertBlock(state, {
		type: "paragraph",
		attributes: {},
		children: [image],
		position: NO_POSITION,
	});
}

/** Replaces a suggestion's trigger and query with `text`, as plain text. */
function replaceRange(state: EditorState, range: SuggestRange, text: string): EditorState {
	return insertText({ ...deleteBetween(state, range.from, range.to), marks: [] }, text);
}

/**
 * `:` suggestions over the Unicode catalog, open once the query is long enough to rank. A
 * pick writes the glyph, which the stored body keeps as written.
 */
function emojiSuggestions(): Suggestions<UnicodeEmoji> {
	return new Suggestions<UnicodeEmoji>({
		trigger: ":",
		items: (query) =>
			query.length < SUGGEST_MIN_CHARS ? [] : searchEmojis(emojis, query).filter(isUnicodeEmoji),
		select: (entry, { state, range }) => replaceRange(state, range, entry.emoji),
	});
}

/** Keeps a toolbar button's press from taking focus, so its command reads the editor's selection. */
function keepFocus() {
	return on<HTMLButtonElement, "mousedown">("mousedown", (event) => event.preventDefault());
}

/**
 * The writing column's body: the post as it will read, edited in place. The form posts the
 * document, which the server stores as Markdown, and a reset puts back the body it loaded with.
 */
export const CmsBodyEditor = clientEntry(
	import.meta.url,
	function CmsBodyEditor(handle: Handle<BodyEditorProps>) {
		return () => <BodyEditor {...handle.props} />;
	},
);

/**
 * The editor, toolbar and menus inside an island that owns them. Every edit fires `input` from
 * the field holding the document's JSON, so a wrapper can follow the body as it is written.
 */
export function BodyEditor(handle: Handle<BodyEditorProps>) {
	let slash = slashCommands(defaultSlashCommands());
	let emoji = emojiSuggestions();
	let editor = new Editor(documentOf(handle.props.document), {
		extensions: [
			...defaultExtensions(),
			codeBlocks({
				languages: CODE_LANGUAGES,
				title: ["path", "title"],
				tokenizer: loadTokenizer,
			}),
			slash,
			emoji,
		],
	});
	let state = editor.state;
	let linkField: HTMLInputElement | undefined;
	let imageField: HTMLInputElement | undefined;
	let altField: HTMLInputElement | undefined;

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

	/** Runs a formatting command as one undo step. */
	function run(command: (current: EditorState) => EditorState): void {
		editor.run(command, "format");
	}

	/** Fills the link field with the address of the link at the selection, then focuses it. */
	function openLink(): void {
		if (!linkField) return;
		let selected = getSelection()?.focusNode;
		let element = selected instanceof Element ? selected : selected?.parentElement;
		let anchor = editor.root?.contains(element ?? null) ? element?.closest("a[href]") : null;
		linkField.value = anchor?.getAttribute("href") ?? "";
		linkField.focus();
	}

	/** Links the selection to the typed address, or unlinks it when the field is empty. */
	function applyLink(): void {
		let href = linkField?.value.trim() ?? "";
		linkField?.closest<HTMLElement>("[popover]")?.hidePopover();
		run((current) => setLink(current, href === "" ? null : href));
	}

	/** Inserts the image the popover describes, then empties its fields for the next one. */
	function applyImage(): void {
		let src = imageField?.value.trim() ?? "";
		let alt = altField?.value.trim() ?? "";
		imageField?.closest<HTMLElement>("[popover]")?.hidePopover();
		if (src === "") return;
		run((current) => insertImage(current, src, alt));
		if (imageField) imageField.value = "";
		if (altField) altField.value = "";
	}

	/** Applies a popover's action on Enter, so a field inside it never submits the post. */
	function submitOnEnter(apply: () => void) {
		return on<HTMLInputElement, "keydown">("keydown", (event) => {
			if (event.key !== "Enter") return;
			event.preventDefault();
			apply();
		});
	}

	return () => {
		let { name, label, placeholder, minHeight = "20rem", describedBy, invalid } = handle.props;
		let linked = hasMark(state, "link");
		let list = listKindAt(state.document, state.selection.focus.path);
		let menuMix = [
			minIs("14rem"),
			z(40),
			text("sm"),
			shadow("lg"),
			raw({ maxInlineSize: "min(22rem, calc(100vw - 2rem))" }),
		];

		return (
			<div mix={[vstack({ gap: 4, align: "stretch" }), minIs(0), ref(follow)]}>
				<div
					role="toolbar"
					aria-label="Formatting"
					mix={[
						hstack({ gap: 0.5, align: "center" }),
						flexWrap("wrap"),
						sticky(),
						insTop(0),
						z(10),
						pb(2),
						bg(),
					]}
				>
					<Tool label="Heading" pressed={isHeading(state, 2)} press={() => run(toggleHeading(2))}>
						<Heading2Icon size={16} aria-hidden="true" />
					</Tool>
					<Tool
						label="Subheading"
						pressed={isHeading(state, 3)}
						press={() => run(toggleHeading(3))}
					>
						<Heading3Icon size={16} aria-hidden="true" />
					</Tool>
					<Separator />
					{MARKS.map((mark) => (
						<Tool
							label={mark.label}
							pressed={hasMark(state, mark.type)}
							press={() => run((current) => toggleMark(current, mark.type))}
						>
							<mark.Icon size={16} aria-hidden="true" />
						</Tool>
					))}
					<ToggleButton
						type="button"
						variant="ghost"
						size="sm"
						aria-label="Link"
						title="Link"
						aria-pressed={linked}
						popovertarget={LINK_POPOVER}
						mix={[keepFocus(), squareButton()]}
					>
						<LinkIcon size={16} aria-hidden="true" />
					</ToggleButton>
					<Separator />
					<Tool
						label="Bulleted list"
						pressed={list === "bullet"}
						press={() => run((current) => toggleList(current, "bullet"))}
					>
						<ListIcon size={16} aria-hidden="true" />
					</Tool>
					<Tool
						label="Numbered list"
						pressed={list === "ordered"}
						press={() => run((current) => toggleList(current, "ordered"))}
					>
						<ListOrderedIcon size={16} aria-hidden="true" />
					</Tool>
					<Tool label="Quote" pressed={inQuote(state)} press={() => run(toggleBlockquote)}>
						<TextQuoteIcon size={16} aria-hidden="true" />
					</Tool>
					<Tool
						label="Code block"
						pressed={blockTypeAt(state)?.type === "code"}
						press={() => run(toggleCodeBlock)}
					>
						<SquareCodeIcon size={16} aria-hidden="true" />
					</Tool>
					<Button
						type="button"
						variant="ghost"
						color="neutral"
						size="sm"
						aria-label="Image"
						title="Image"
						popovertarget={IMAGE_POPOVER}
						mix={[keepFocus(), squareButton()]}
					>
						<ImageIcon size={16} aria-hidden="true" />
					</Button>
					<Popover
						id={LINK_POPOVER}
						placement="bottom-start"
						aria-label="Link"
						mix={[
							hstack({ gap: 1, align: "center" }),
							p(1),
							raw({ inlineSize: "min(24rem, calc(100vw - 2rem))" }),
							on<HTMLDivElement, "toggle">("toggle", (event) => {
								if (event.newState === "open") openLink();
							}),
						]}
					>
						<Input
							type="url"
							aria-label="Link address"
							placeholder="https://"
							autoComplete="off"
							mix={[
								minIs(0),
								raw({ flex: "1" }),
								ref((node: HTMLInputElement) => (linkField = node)),
								submitOnEnter(applyLink),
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
						<Button type="button" color="brand" size="sm" mix={[on("click", applyLink)]}>
							Apply
						</Button>
					</Popover>
					<Popover
						id={IMAGE_POPOVER}
						placement="bottom-end"
						aria-label="Image"
						mix={[
							vstack({ gap: 2, align: "stretch" }),
							p(3),
							raw({ inlineSize: "min(24rem, calc(100vw - 2rem))" }),
							on<HTMLDivElement, "toggle">("toggle", (event) => {
								if (event.newState === "open") imageField?.focus();
							}),
						]}
					>
						<Input
							type="url"
							aria-label="Image address"
							placeholder="https://"
							autoComplete="off"
							mix={[
								ref((node: HTMLInputElement) => (imageField = node)),
								submitOnEnter(applyImage),
							]}
						/>
						<Input
							type="text"
							aria-label="Alt text"
							placeholder="What the image shows"
							autoComplete="off"
							mix={[ref((node: HTMLInputElement) => (altField = node)), submitOnEnter(applyImage)]}
						/>
						<Button type="button" color="brand" size="sm" mix={[on("click", applyImage)]}>
							Insert image
						</Button>
					</Popover>
				</div>
				<WysiwygEditor
					editor={editor}
					name={name}
					aria-label={label}
					aria-placeholder={placeholder}
					aria-describedby={describedBy}
					aria-invalid={invalid ? "true" : undefined}
					mix={[
						vars({
							"wysiwyg-border": "none",
							"wysiwyg-padding": "0",
							"wysiwyg-radius": "0",
							"wysiwyg-focus-ring": "none",
							"wysiwyg-min-height": minHeight,
							"wysiwyg-line-height": "1.7",
						}),
						minIs(0),
						fg("neutral.emphasis"),
						text("lg"),
						when("& a", [fg("brand"), textDecoration("underline")]),
						raw({ "& img": { maxInlineSize: "100%", blockSize: "auto" } }),
						codeBlockLook(),
					]}
				/>
				<WysiwygSuggestions
					suggestions={slash}
					editor={editor}
					aria-label="Insert block"
					mix={menuMix}
				>
					{(command: SlashCommand) => <span mix={[weight("medium")]}>{command.label}</span>}
				</WysiwygSuggestions>
				<WysiwygSuggestions suggestions={emoji} editor={editor} aria-label="Emoji" mix={menuMix}>
					{(entry: UnicodeEmoji) => (
						<span mix={[hstack({ gap: 1.5, align: "center" })]}>
							<span aria-hidden="true" mix={[text("lg")]}>
								{entry.emoji}
							</span>
							<span>{`:${preferredName(entry)}:`}</span>
						</span>
					)}
				</WysiwygSuggestions>
			</div>
		);
	};
}

/**
 * Code blocks as a published post frames them: the same card, header and line marks, with the
 * header holding the block's file name, language and the buttons that mark selected lines.
 */
function codeBlockLook() {
	return [
		when("& [data-view=code]", [
			m(0),
			mbe(4),
			minIs(0),
			rounded("lg"),
			border({ color: "neutral.border", width: 1, style: "solid" }),
			bg("neutral.bg-tint"),
			raw({ overflow: "hidden" }),
			codeBlockText(),
		]),
		when("& [data-slot=code-header]", [
			hstack({ gap: 2, align: "center" }),
			flexWrap("wrap"),
			minBs("2.5rem"),
			pi(4, 1),
			borderEdge("block-end", { color: "neutral.border", width: 1, style: "solid" }),
			text("xs"),
			fg("neutral"),
		]),
		when("& [data-slot=code-title]", [
			minIs(0),
			pi(1),
			bs(7),
			rounded("sm"),
			font("mono"),
			text("xs"),
			fg("neutral.emphasis"),
			raw({ flex: "1 1 9rem", border: 0, background: "transparent", outline: "none" }),
			hover(bg("neutral.bg-tint-hover")),
			focusVisible(bg("neutral.bg-tint-hover")),
		]),
		when("& [data-slot=code-language]", [
			bs(7),
			pi(1),
			rounded("sm"),
			text("xs"),
			fg("neutral"),
			raw({ border: 0, background: "transparent" }),
			hover(bg("neutral.bg-tint-hover")),
		]),
		when("& [data-slot=code-marks]", [hstack({ gap: 0.5, align: "center" }), shrink(0)]),
		when("& [data-slot=code-mark]", [
			bs(7),
			pi(2),
			rounded("sm"),
			text("xs"),
			weight("medium"),
			fg("neutral"),
			raw({ border: 0, background: "transparent", cursor: "pointer" }),
			hover(bg("neutral.bg-tint-hover")),
			disabled(raw({ opacity: 0.5, cursor: "default" })),
		]),
		when('& [data-slot=code-mark][data-mark="highlight"]', [
			aria("pressed", "true", [bg("brand.tint"), fg("brand.emphasis")]),
		]),
		when('& [data-slot=code-mark][data-mark="add"]', [
			aria("pressed", "true", [bg("success.tint"), fg("success.emphasis")]),
		]),
		when('& [data-slot=code-mark][data-mark="remove"]', [
			aria("pressed", "true", [bg("danger.tint"), fg("danger.emphasis")]),
		]),
	];
}

/** The square, compact size every toolbar button shares. */
function squareButton() {
	return [is(8), bs(8), pi(0), shrink(0)];
}

/** Props accepted by {@link Tool}. */
interface ToolProps {
	label: string;
	/** Whether the formatting applies where the caret sits. */
	pressed: boolean;
	press: () => void;
	children: RemixNode;
}

/** A toolbar button that shows as pressed while its formatting applies at the caret. */
function Tool(handle: Handle<ToolProps>) {
	return () => {
		let { label, pressed, press, children } = handle.props;
		return (
			<ToggleButton
				type="button"
				variant="ghost"
				size="sm"
				aria-label={label}
				title={label}
				aria-pressed={pressed}
				mix={[keepFocus(), squareButton(), on("click", press)]}
			>
				{children}
			</ToggleButton>
		);
	};
}

/** A thin rule between the toolbar's groups. */
function Separator() {
	return () => (
		<span
			aria-hidden="true"
			mix={[raw({ inlineSize: "1px" }), bs(5), mi(1), bg("neutral.border")]}
		/>
	);
}
