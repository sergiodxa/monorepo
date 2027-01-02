/**
 * Client island: a demo's message or description field as a rich-text editor over Markdown,
 * with optional formatting buttons, `:` emoji, `@` mention and `#` reference suggestions, and
 * Enter to send. The form posts the document tree as JSON under `name`, which the server
 * turns into Markdown; the field starts from a tree the server parsed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EmojiEntry } from "@sdxc/emoji";
import type { Markdown } from "@sdxc/markdown";
import type { FormatAction } from "@sdxc/ui/chat/composer-format";
import type { EditorState, Extension, MarkType, SuggestRange } from "@sdxc/wysiwyg";
import type { Handle, RemixNode } from "remix/component";

import { isCustomEmoji, preferredName, searchEmojis, SUGGEST_MIN_CHARS } from "@sdxc/emoji";
import { emojis } from "@sdxc/emoji/catalog";
import {
	BoldIcon,
	CodeIcon,
	ItalicIcon,
	Link2OffIcon,
	LinkIcon,
	ListIcon,
	StrikethroughIcon,
	TextQuoteIcon,
} from "@sdxc/icons";
import { github } from "@sdxc/markdown/plugin/cross-references";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { Button, Popover, ToggleButton } from "@sdxc/ui";
import {
	crossReferences,
	defaultExtensions,
	deleteBetween,
	Editor,
	hasMark,
	insertInline,
	insertParagraph,
	insertText,
	listKindAt,
	referenceSuggestions,
	setLink,
	shortcodeRule,
	Suggestions,
	toggleBlockquote,
	toggleList,
	toggleMark,
} from "@sdxc/wysiwyg";
import { markdownClipboard } from "@sdxc/wysiwyg/markdown-clipboard";
import { WysiwygEditor, WysiwygSuggestions } from "@sdxc/wysiwyg/ui";
import { clientEntry, on, ref } from "remix/component";

import { CATALOG } from "~/resources/views/demo-apps/parley/emoji";

/** The tag a picked mention is drawn as, a pill the server stores as the plain `@handle`. */
export const MENTION_TAG = "mention";

/** The event a demo dispatches on the editable element to write text at its caret. */
export const RICH_TEXT_INSERT_EVENT = "rich-text:insert";

/**
 * Asks a rich-text field to write `text` at its caret, as an emoji grid's pick does. The field
 * reads `text` off any event of this type, so another island's copy of this module works too.
 */
export class RichTextInsertEvent extends Event {
	readonly text: string;

	/** @param text - What the field writes, as if typed */
	constructor(text: string) {
		super(RICH_TEXT_INSERT_EVENT, { bubbles: true });
		this.text = text;
	}
}

/** Someone the `@` suggestions offer; picking them writes `@handle `. */
export type RichTextPerson = {
	handle: string;
	name: string;
	/** A second line, such as their role or whether they are in the conversation. */
	detail?: string;
};

/** An issue or pull request `#` suggests; picking it writes `#number`. */
export type RichTextReference = {
	number: number;
	title: string;
	/** A second line, such as its kind and state. */
	detail?: string;
};

/** The repository whose `#number`, `@handle` and commit references the field recognizes. */
export type RichTextReferences = {
	/** `owner/name`, which a bare `#number` or SHA belongs to. */
	repository: `${string}/${string}`;
	/** Every issue and pull request that exists; `#` suggests them and any other number is unknown. */
	items: RichTextReference[];
};

/** The formatting buttons' accessible names, plus the link popover's words. */
export type RichTextLabels = Record<FormatAction, string> & {
	linkAddress?: string;
	applyLink?: string;
	removeLink?: string;
};

/** Props cross into the browser with the island, so they are a serializable `type`. */
export type RichTextFieldProps = {
	/** The editable element's id, which an emoji grid or a shortcut targets. */
	id: string;
	name: string;
	"aria-label": string;
	/** What the empty field says, as a textarea's placeholder would. */
	placeholder?: string;
	/**
	 * The starting document as JSON, the tree the server parsed, such as a draft a refused send
	 * put back; JSON keeps the recursive tree within what an island's props can declare.
	 */
	defaultDocument?: string;
	/**
	 * `composer` sits borderless inside `@sdxc/ui/chat`'s `Composer`; `field` is a bordered box.
	 *
	 * @default "field"
	 */
	variant?: "composer" | "field";
	/** Enter sends the form when the document has text, Shift+Enter starts a new line. */
	send?: boolean;
	/** Refuses the form's submit while the document is empty. */
	required?: boolean;
	/** Shows bold, italic, strikethrough, code, link, quote and list buttons above the text. */
	toolbar?: boolean;
	/** The toolbar's names, English when omitted. */
	labels?: RichTextLabels;
	/** Suggests emoji after `:` from the Unicode catalog, or Parley's with its custom ones. */
	emoji?: "unicode" | "parley";
	/** People `@` suggests. */
	mentions?: RichTextPerson[];
	/** The aria-label of the mention list. */
	mentionsLabel?: string;
	/** Shows the text for reading, selecting and copying only, as a read-only field does. */
	readOnly?: boolean;
	/** Refuses edits and posts nothing for the field, as a disabled form control does. */
	disabled?: boolean;
	/**
	 * Turns on GitHub-style references: `#number`, `owner/repo#number`, `@handle` and SHAs
	 * highlight as typed, a number or handle naming nothing in the lists as unknown.
	 */
	references?: RichTextReferences;
	/** The aria-label of the reference list. */
	referencesLabel?: string;
	"data-shortcut"?: string;
	"data-shortcut-label"?: string;
};

/** The names the toolbar uses when a demo passes none. */
const DEFAULT_LABELS: RichTextLabels = {
	bold: "Bold",
	italic: "Italic",
	strike: "Strikethrough",
	code: "Code",
	link: "Link",
	quote: "Quote",
	list: "Bulleted list",
};

/** The inline marks the toolbar toggles, in order, with the label key and glyph of each. */
const MARKS = [
	{ type: "strong", label: "bold", Icon: BoldIcon },
	{ type: "emphasis", label: "italic", Icon: ItalicIcon },
	{ type: "strikethrough", label: "strike", Icon: StrikethroughIcon },
	{ type: "code", label: "code", Icon: CodeIcon },
] as const satisfies ReadonlyArray<{
	type: Exclude<MarkType, "link">;
	label: FormatAction;
	Icon: unknown;
}>;

/** How many people the mention list shows at once. */
const MENTION_LIMIT = 6;

/** The position a hand-built document carries, which nothing reads back. */
const EMPTY_POSITION: Markdown.Position = {
	start: { line: 1, column: 1, offset: 0 },
	end: { line: 1, column: 1, offset: 0 },
};

/** The document an empty field holds. */
const EMPTY_DOCUMENT: Markdown.Document = {
	type: "document",
	children: [],
	position: EMPTY_POSITION,
};

/** @returns The tree `json` holds, or an empty document when there is none */
function startingDocument(json: string | undefined): Markdown.Document {
	if (json === undefined) return EMPTY_DOCUMENT;
	try {
		return JSON.parse(json) as Markdown.Document;
	} catch {
		return EMPTY_DOCUMENT;
	}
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

/** The people whose handle or a word of whose name starts with `query`, then those containing it. */
function matchPeople(people: readonly RichTextPerson[], query: string): RichTextPerson[] {
	let needle = query.toLowerCase();
	let starts = (person: RichTextPerson) =>
		person.handle.toLowerCase().startsWith(needle) ||
		person.name
			.toLowerCase()
			.split(/\s+/)
			.some((word) => word.startsWith(needle));
	let contains = (person: RichTextPerson) =>
		person.handle.toLowerCase().includes(needle) || person.name.toLowerCase().includes(needle);
	let first = people.filter(starts);
	let rest = people.filter((person) => !starts(person) && contains(person));
	return [...first, ...rest].slice(0, MENTION_LIMIT);
}

/** Replaces a suggestion's trigger and query with `text` and a space, in plain text. */
function replaceRange(state: EditorState, range: SuggestRange, text: string): EditorState {
	return insertText({ ...deleteBetween(state, range.from, range.to), marks: [] }, `${text} `);
}

/**
 * Turns a typed `:shortcode:` naming a Unicode emoji in `catalog` into its glyph; a custom
 * emoji stays as its `:name:`, which the message renderer draws.
 */
function shortcodes(catalog: readonly EmojiEntry[]): Extension {
	let glyphs = new Map<string, string>();
	for (let entry of catalog) {
		if (isCustomEmoji(entry)) continue;
		for (let code of entry.shortcodes) if (!glyphs.has(code)) glyphs.set(code, entry.emoji);
	}
	return { rules: [shortcodeRule((name) => glyphs.get(name))] };
}

/** `:` suggestions over `catalog`, which open once the query is long enough to rank. */
function emojiSuggestions(catalog: readonly EmojiEntry[]): Suggestions<EmojiEntry> {
	return new Suggestions<EmojiEntry>({
		trigger: ":",
		items: (query) => (query.length < SUGGEST_MIN_CHARS ? [] : searchEmojis(catalog, query)),
		select: (entry, { state, range }) =>
			replaceRange(state, range, isCustomEmoji(entry) ? `:${preferredName(entry)}:` : entry.emoji),
	});
}

/**
 * `@` suggestions over `people`, writing a pill the caret steps over and Backspace removes
 * whole; the server stores it as the plain `@handle` a message renderer links.
 */
function mentionSuggestions(people: readonly RichTextPerson[]): Suggestions<RichTextPerson> {
	return new Suggestions<RichTextPerson>({
		trigger: "@",
		items: (query) => matchPeople(people, query),
		select: (person, { state, range }) => {
			let pill: Markdown.Tag = {
				type: "tag",
				name: MENTION_TAG,
				attributes: { handle: person.handle, name: person.name },
				children: [],
				position: EMPTY_POSITION,
			};
			let next = insertInline(deleteBetween(state, range.from, range.to), pill);
			return insertText({ ...next, marks: [] }, " ");
		},
	});
}

/** Registers the mention tag, so a pasted or seeded `<mention>` reads as a pill too. */
const MENTION_TAGS: Extension = { markdown: { tags: { [MENTION_TAG]: { content: "none" } } } };

/** A mention pill as the editor draws it: the person's name on a tinted chip. */
function MentionPill(handle: Handle<{ handle?: string; name?: string; children?: RemixNode }>) {
	return () => (
		<span
			data-mention={handle.props.handle}
			title={`@${handle.props.handle}`}
			mix={[
				raw({
					paddingInline: "0.1875rem",
					borderRadius: "0.25rem",
					fontWeight: "600",
					color: "var(--ui-brand-fg-emphasis)",
					backgroundColor: "var(--ui-brand-bg-tint)",
				}),
			]}
		>
			@{handle.props.name ?? handle.props.handle}
		</span>
	);
}

/** The components the editor draws its islands with. */
const ISLAND_COMPONENTS = { [MENTION_TAG]: MentionPill };

/** A `#` suggestion: the reference with the `#number` a pick writes. */
type ReferenceItem = RichTextReference & { written: string };

/** `#` suggestions over `items`, by number or by a word of the title. */
function referenceMenu(items: readonly RichTextReference[]): Suggestions<ReferenceItem> {
	let all = items.map((item) => ({ ...item, written: `#${item.number}` }));
	return referenceSuggestions<ReferenceItem>({
		items: (query) => {
			let needle = query.toLowerCase();
			let found = all.filter(
				(item) =>
					String(item.number).startsWith(needle) || item.title.toLowerCase().includes(needle),
			);
			return found.slice(0, MENTION_LIMIT);
		},
	});
}

/**
 * Highlights references with the rules the page links them by, answering from the props: a
 * number of this repository not in `items`, a handle not in `people` or another repository's
 * issue is unknown, and a SHA stays known since the field holds no history.
 */
function referenceHighlights(
	references: RichTextReferences,
	people: readonly RichTextPerson[],
): Extension {
	let numbers = new Set(references.items.map((item) => item.number));
	let handles = new Set(people.map((person) => person.handle.toLowerCase()));
	let [owner, repo] = references.repository.toLowerCase().split("/");
	return crossReferences([github({ repository: references.repository })], {
		delay: 0,
		resolve: async (found) =>
			found.map((reference) => {
				if (reference.kind === "user") return handles.has(reference.name.toLowerCase()) || null;
				if (reference.kind === "commit") return true;
				let here =
					reference.owner?.toLowerCase() === owner && reference.repo?.toLowerCase() === repo;
				return (here && numbers.has(reference.number)) || null;
			}),
	});
}

/** The stop control a streaming reply shows in the form, while it shows. */
function stopControl(form: HTMLFormElement | null | undefined): HTMLElement | null {
	let stop = form?.querySelector<HTMLElement>('[data-slot="composer-stop"]');
	return stop && stop.checkVisibility() ? stop : null;
}

/**
 * Whether the field holds nothing worth sending: only paragraphs of spaces and line breaks, as
 * an empty field does. A pill, an emoji tag, a list or a code block counts as content.
 */
function isBlank(editor: Editor): boolean {
	return editor.state.document.children.every(
		(block) =>
			block.type === "paragraph" &&
			block.children.every(
				(node) =>
					node.type === "softBreak" ||
					node.type === "hardBreak" ||
					(node.type === "text" && node.value.trim() === ""),
			),
	);
}

/**
 * Enter sends the form when the document has text and Shift+Enter splits the block, as Enter
 * would without sending; Escape stops a streaming reply. Listed before the suggestions, so an
 * open menu takes Enter and Escape first, and with blocks selected the keys go to the editor.
 */
function sendKeys(): Extension {
	return {
		keys: {
			Enter: (editor) => {
				if (editor.selectedBlocks) return false;
				let form = editor.root?.closest("form");
				if (stopControl(form) || isBlank(editor)) return true;
				form?.requestSubmit();
			},
			"Shift-Enter": (editor) => {
				if (editor.selectedBlocks) return false;
				editor.run(insertParagraph, "insertParagraph");
			},
			Escape: (editor) => {
				let stop = stopControl(editor.root?.closest("form"));
				if (!stop) return false;
				stop.click();
			},
		},
	};
}

/**
 * Empties the editor once the submission it belongs to has been read. A script that takes the
 * submission over reads it during `submit`, so the editor empties a task later; a navigation
 * takes the form data when its `navigate` event fires, so it empties after that.
 */
function clearAfterSubmit(event: SubmitEvent, editor: Editor, signal: AbortSignal) {
	let clear = () => setTimeout(() => editor.clear());
	let navigation = editor.root?.ownerDocument.defaultView?.navigation;
	if (navigation === undefined) return clear();
	let controller = new AbortController();
	signal.addEventListener("abort", () => controller.abort(), { once: true });
	navigation.addEventListener("navigate", clear, { once: true, signal: controller.signal });
	setTimeout(() => {
		if (!event.defaultPrevented) return;
		controller.abort();
		editor.clear();
	});
}

/** Keeps a toolbar button's press from taking focus, so the command reads the editor's selection. */
function keepFocus() {
	return on<HTMLButtonElement, "mousedown">("mousedown", (event) => event.preventDefault());
}

/** The editable area's look for each variant, through the editor's `--wysiwyg-*` properties. */
function variantMix(variant: "composer" | "field") {
	if (variant === "composer") {
		return raw({
			"--wysiwyg-border": "none",
			"--wysiwyg-padding": "0.5rem",
			"--wysiwyg-radius": "0",
			"--wysiwyg-min-height": "calc(1lh + 1rem)",
			"--wysiwyg-line-height": "1.5",
			"--wysiwyg-focus-ring": "none",
			maxBlockSize: "var(--ui-composer-max-block-size, calc(12lh + 1rem))",
			overflowY: "auto",
			fontSize: "1rem",
			"& p": { marginBlockEnd: "0.25rem" },
		});
	}
	return raw({
		"--wysiwyg-border": "1px solid var(--ui-neutral-border)",
		"--wysiwyg-padding": "0.5rem 0.75rem",
		"--wysiwyg-radius": "var(--ui-radius-md, 0.375rem)",
		"--wysiwyg-min-height": "calc(3lh + 1rem)",
		"--wysiwyg-line-height": "1.5",
		backgroundColor: "var(--ui-neutral-bg-tint)",
		color: "var(--ui-neutral-fg-emphasis)",
		fontSize: "0.875rem",
		"& p": { marginBlockEnd: "0.5rem" },
	});
}

/**
 * A rich-text field that posts its document tree under `name`: messages and comments get bold, links,
 * quotes and lists without writing Markdown, and a composer sends on Enter.
 */
export const RichTextField = clientEntry(
	import.meta.url,
	function RichTextField(handle: Handle<RichTextFieldProps>) {
		let { emoji, mentions, references, defaultDocument } = handle.props;
		let emojiMenu =
			emoji === undefined ? undefined : emojiSuggestions(emoji === "parley" ? CATALOG : emojis);
		let mentionMenu =
			mentions === undefined || mentions.length === 0 ? undefined : mentionSuggestions(mentions);
		let issueMenu =
			references === undefined || references.items.length === 0
				? undefined
				: referenceMenu(references.items);
		let editor = new Editor(startingDocument(defaultDocument), {
			extensions: [
				...defaultExtensions(),
				...(handle.props.send ? [sendKeys()] : []),
				...(emojiMenu ? [emojiMenu] : []),
				...(emoji === undefined ? [] : [shortcodes(emoji === "parley" ? CATALOG : emojis)]),
				...(mentionMenu ? [mentionMenu, MENTION_TAGS] : []),
				...(issueMenu ? [issueMenu] : []),
				...(references ? [referenceHighlights(references, mentions ?? [])] : []),
				markdownClipboard(),
			],
		});
		let state = editor.state;
		let linkField: HTMLInputElement | undefined;

		/**
		 * Follows the editor for as long as the island is mounted: redraws the toolbar as the
		 * selection moves, writes inserted text at the caret, refuses an empty required submit
		 * and empties a composer once its message went.
		 */
		function follow(node: HTMLElement, signal: AbortSignal): void {
			editor.addEventListener(
				"select",
				(event) => {
					state = event.state;
					void handle.update();
				},
				{ signal },
			);
			node.addEventListener(
				RICH_TEXT_INSERT_EVENT,
				(event) => {
					let { text } = event as Partial<RichTextInsertEvent>;
					if (typeof text !== "string") return;
					editor.run((current) => insertText(current, text), "insertText");
				},
				{ signal },
			);
			node.closest("form")?.addEventListener(
				"submit",
				(event) => {
					if (event.defaultPrevented) return;
					let skip = event.submitter instanceof HTMLButtonElement && event.submitter.formNoValidate;
					if (handle.props.required && !skip && isBlank(editor)) {
						event.preventDefault();
						editor.root?.focus();
						return;
					}
					if (handle.props.send) clearAfterSubmit(event, editor, signal);
				},
				{ signal },
			);
		}

		/** Runs a formatting command on the editor and returns focus to it. */
		function run(command: (current: EditorState) => EditorState): void {
			editor.run(command, "format");
		}

		/** Links the selection to the address typed into the popover, then closes it. */
		function applyLink(): void {
			let href = linkField?.value.trim() ?? "";
			linkField?.closest<HTMLElement>("[popover]")?.hidePopover();
			run((current) => setLink(current, href === "" ? null : href));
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

		return () => {
			let {
				id,
				name,
				placeholder,
				variant = "field",
				toolbar,
				labels = DEFAULT_LABELS,
				required,
				readOnly,
				disabled,
				mentionsLabel = "People to mention",
				referencesLabel = "Issues and pull requests",
				"aria-label": label,
				"data-shortcut": shortcut,
				"data-shortcut-label": shortcutLabel,
			} = handle.props;
			let linked = hasMark(state, "link");
			let locked = readOnly === true || disabled === true;
			let list = listKindAt(state.document, state.selection.focus.path);
			let linkPopover = `${id}-link`;
			let suggestionMix = raw({
				minInlineSize: "14rem",
				maxInlineSize: "min(22rem, calc(100vw - 2rem))",
				zIndex: "40",
				fontSize: "0.875rem",
				boxShadow: "0 12px 32px -12px rgb(0 0 0 / 0.35)",
			});

			return (
				<div
					mix={[
						raw({
							display: "grid",
							gap: "0.25rem",
							minInlineSize: "0",
							"& [contenteditable] a[href]": {
								color: "var(--ui-brand-fg, LinkText)",
								textDecorationLine: "underline",
								textDecorationThickness: "1px",
								textUnderlineOffset: "0.15em",
							},
							"& *::highlight(reference)": { color: "var(--ui-brand-fg, LinkText)" },
							"& *::highlight(reference-unknown)": {
								textDecorationLine: "underline",
								textDecorationStyle: "wavy",
								textDecorationColor: "var(--ui-danger-fg, red)",
							},
						}),
						ref(follow),
					]}
				>
					{toolbar ? (
						<div
							role="toolbar"
							aria-label="Formatting"
							mix={[
								hstack({ gap: 0.5, align: "center" }),
								raw(
									variant === "composer"
										? {
												borderBlockEnd: "1px solid var(--ui-neutral-border)",
												paddingBlockEnd: "0.25rem",
											}
										: {},
								),
								media("(scripting: none)", raw({ display: "none" })),
							]}
						>
							{MARKS.map((mark) => (
								<FormatToggle
									label={labels[mark.label]}
									disabled={locked}
									pressed={hasMark(state, mark.type)}
									press={() => run((current) => toggleMark(current, mark.type))}
								>
									<mark.Icon size={16} aria-hidden="true" />
								</FormatToggle>
							))}
							<ToggleButton
								type="button"
								variant="ghost"
								size="sm"
								aria-label={labels.link}
								title={labels.link}
								aria-pressed={linked}
								disabled={locked}
								popovertarget={linkPopover}
								mix={[keepFocus(), squareButton()]}
							>
								<LinkIcon size={16} aria-hidden="true" />
							</ToggleButton>
							<FormatToggle
								label={labels.quote}
								disabled={locked}
								pressed={inQuote(state)}
								press={() => run(toggleBlockquote)}
							>
								<TextQuoteIcon size={16} aria-hidden="true" />
							</FormatToggle>
							<FormatToggle
								label={labels.list}
								disabled={locked}
								pressed={list === "bullet"}
								press={() => run((current) => toggleList(current, "bullet"))}
							>
								<ListIcon size={16} aria-hidden="true" />
							</FormatToggle>
							<Popover
								id={linkPopover}
								placement="top-start"
								aria-label={labels.link}
								mix={[
									hstack({ gap: 1, align: "center" }),
									raw({
										inlineSize: "min(22rem, calc(100vw - 2rem))",
										padding: "0.25rem 0.25rem 0.25rem 0.75rem",
									}),
									on<HTMLDivElement, "toggle">("toggle", (event) => {
										if (event.newState === "open") openLink();
									}),
								]}
							>
								<input
									type="url"
									aria-label={labels.linkAddress ?? "Link address"}
									placeholder="https://"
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
											paddingBlock: "0.375rem",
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
										aria-label={labels.removeLink ?? "Remove link"}
										title={labels.removeLink ?? "Remove link"}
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
								<Button
									type="button"
									color="brand"
									size="sm"
									mix={[on("click", () => applyLink())]}
								>
									{labels.applyLink ?? "Apply"}
								</Button>
							</Popover>
						</div>
					) : null}
					<div mix={[raw({ minInlineSize: "0" })]}>
						<WysiwygEditor
							editor={editor}
							components={ISLAND_COMPONENTS}
							readOnly={readOnly}
							disabled={disabled}
							id={id}
							name={name}
							aria-label={label}
							aria-placeholder={placeholder}
							aria-required={required ? "true" : undefined}
							data-shortcut={shortcut}
							data-shortcut-label={shortcutLabel}
							mix={[variantMix(variant)]}
						/>
					</div>
					{emojiMenu ? (
						<WysiwygSuggestions
							suggestions={emojiMenu}
							editor={editor}
							aria-label="Emoji"
							mix={[suggestionMix]}
						>
							{(entry: EmojiEntry) => <EmojiOption entry={entry} />}
						</WysiwygSuggestions>
					) : null}
					{mentionMenu ? (
						<WysiwygSuggestions
							suggestions={mentionMenu}
							editor={editor}
							aria-label={mentionsLabel}
							mix={[suggestionMix]}
						>
							{(person: RichTextPerson) => <MentionOption person={person} />}
						</WysiwygSuggestions>
					) : null}
					{issueMenu ? (
						<WysiwygSuggestions
							suggestions={issueMenu}
							editor={editor}
							aria-label={referencesLabel}
							mix={[suggestionMix]}
						>
							{(reference: ReferenceItem) => <ReferenceOption reference={reference} />}
						</WysiwygSuggestions>
					) : null}
				</div>
			);
		};
	},
);

/** The square, compact size every toolbar button shares. */
function squareButton() {
	return raw({
		inlineSize: "2rem",
		blockSize: "2rem",
		minInlineSize: "2rem",
		paddingInline: "0",
		flexShrink: "0",
	});
}

/** Props accepted by {@link FormatToggle}. */
interface FormatToggleProps {
	label: string;
	disabled?: boolean;
	/** Whether the formatting applies where the caret sits. */
	pressed: boolean;
	press: () => void;
	children: RemixNode;
}

/** A formatting button that shows as pressed while its formatting applies at the caret. */
function FormatToggle(handle: Handle<FormatToggleProps>) {
	return () => {
		let { label, pressed, press, disabled, children } = handle.props;
		return (
			<ToggleButton
				type="button"
				variant="ghost"
				size="sm"
				aria-label={label}
				title={label}
				aria-pressed={pressed}
				disabled={disabled}
				mix={[keepFocus(), squareButton(), on("click", press)]}
			>
				{children}
			</ToggleButton>
		);
	};
}

/** An emoji suggestion: the glyph or the custom image, then its shortcode. */
function EmojiOption(handle: Handle<{ entry: EmojiEntry }>) {
	return () => {
		let { entry } = handle.props;
		return (
			<span mix={[hstack({ gap: 1.5, align: "center" })]}>
				{isCustomEmoji(entry) ? (
					<img
						src={entry.src}
						alt=""
						width={20}
						height={20}
						mix={[raw({ inlineSize: "1.25rem", blockSize: "1.25rem" })]}
					/>
				) : (
					<span aria-hidden="true" mix={[raw({ fontSize: "1.125rem", lineHeight: "1" })]}>
						{entry.emoji}
					</span>
				)}
				<span>{`:${preferredName(entry)}:`}</span>
			</span>
		);
	};
}

/** A mention suggestion: the name and handle, with their detail beneath. */
function MentionOption(handle: Handle<{ person: RichTextPerson }>) {
	return () => {
		let { person } = handle.props;
		return (
			<span mix={[raw({ display: "grid", gap: "0.0625rem", minInlineSize: "0" })]}>
				<span>
					<strong mix={[raw({ fontWeight: "600" })]}>{person.name}</strong>{" "}
					<span mix={[fg("neutral.muted")]}>{`@${person.handle}`}</span>
				</span>
				{person.detail === undefined ? null : (
					<span
						mix={[
							fg("neutral.muted"),
							raw({
								fontSize: "0.75rem",
								overflow: "hidden",
								textOverflow: "ellipsis",
								whiteSpace: "nowrap",
							}),
						]}
					>
						{person.detail}
					</span>
				)}
			</span>
		);
	};
}

/** A reference suggestion: the number and title, with its kind and state beneath. */
function ReferenceOption(handle: Handle<{ reference: ReferenceItem }>) {
	return () => {
		let { reference } = handle.props;
		return (
			<span mix={[raw({ display: "grid", gap: "0.0625rem", minInlineSize: "0" })]}>
				<span mix={[raw({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })]}>
					<span mix={[fg("neutral.muted")]}>{reference.written}</span>{" "}
					<strong mix={[raw({ fontWeight: "600" })]}>{reference.title}</strong>
				</span>
				{reference.detail === undefined ? null : (
					<span mix={[fg("neutral.muted"), raw({ fontSize: "0.75rem" })]}>{reference.detail}</span>
				)}
			</span>
		);
	};
}
