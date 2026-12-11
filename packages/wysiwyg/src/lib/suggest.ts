/**
 * Suggestions as the caret types after a trigger character: the slash menu, mentions,
 * emoji. The engine follows the selection, asks the app for items (possibly over the
 * network), and replaces the trigger and query with the item picked; a UI only draws it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Editor } from "./editor.js";
import type { Extension, KeyCommand } from "./extension.js";
import type { BlockType, ListKind } from "./format.js";
import type { EditorState, Point } from "./state.js";

import { insertInline, insertText, segmentable } from "./edit.js";
import { TypedEventTarget } from "./events.js";
import { setBlockType, toggleBlockquote, toggleList } from "./format.js";
import { deleteBetween, insertThematicBreak } from "./rules.js";
import { runsOf } from "./runs.js";
import { isCollapsed, textblockAt } from "./state.js";

/** What a pick replaces: the trigger and the query typed after it, in the caret's textblock. */
export interface SuggestRange {
	from: Point;
	to: Point;
}

/** Fired on a {@link Suggestions} whenever it opens, closes, loads or moves its highlight. */
export class SuggestionsChangeEvent extends Event {
	/** @param type - Always `change` */
	constructor() {
		super("change");
	}
}

/** Types for {@link Suggestions}. */
export namespace Suggestions {
	/** How suggestions find and insert their items. */
	export interface Options<Item> {
		/** The character that opens the menu, such as `/` or `@`. */
		trigger: string;
		/** Opens only at the start of a paragraph, as a block menu does. */
		startOfBlock?: boolean;
		/** The items matching `query`; abort work when `signal` aborts, since the next keystroke replaced it. */
		items(query: string, context: { signal: AbortSignal }): Item[] | Promise<Item[]>;
		/** The state after picking `item`, from the state with the trigger and query still in place. */
		select(item: Item, context: { state: EditorState; range: SuggestRange }): EditorState;
	}

	/** The events suggestions dispatch. */
	export interface EventMap {
		change: SuggestionsChangeEvent;
	}
}

/**
 * A suggestion menu's state, kept by the editor as an extension: whether it is open, the
 * query, the items and which one is highlighted. Arrow keys move the highlight, Enter or
 * Tab picks, Escape closes until the caret leaves the trigger.
 *
 * @template Item - What the app's lookup returns
 * @example let slash = slashCommands(); new Editor(document, { extensions: [...defaultExtensions(), slash] })
 */
export class Suggestions<Item> extends TypedEventTarget<Suggestions.EventMap> implements Extension {
	readonly options: Suggestions.Options<Item>;
	readonly keys: Record<string, KeyCommand>;
	#editor: Editor | undefined;
	#range: SuggestRange | undefined;
	#query = "";
	#items: Item[] = [];
	#index = 0;
	#loading = false;
	#dismissed: Point | undefined;
	#lookup: AbortController | undefined;

	/** @param options - The trigger, the lookup and what a pick inserts */
	constructor(options: Suggestions.Options<Item>) {
		super();
		this.options = options;
		let whenOpen = (action: () => void): KeyCommand => {
			return () => {
				if (!this.open) return false;
				action();
			};
		};
		this.keys = {
			ArrowDown: whenOpen(() => this.highlight(this.#index + 1)),
			ArrowUp: whenOpen(() => this.highlight(this.#index - 1)),
			Enter: whenOpen(() => this.pick()),
			Tab: whenOpen(() => this.pick()),
			Escape: whenOpen(() => this.dismiss()),
		};
	}

	/** Whether the caret is in a trigger and the menu shows. */
	get open(): boolean {
		return this.#range !== undefined;
	}

	/** The text typed after the trigger. */
	get query(): string {
		return this.#query;
	}

	/** The items for the current query; the previous query's stay while the next loads. */
	get items(): readonly Item[] {
		return this.#items;
	}

	/** Which item Enter picks. */
	get index(): number {
		return this.#index;
	}

	/** Whether a lookup is in flight. */
	get loading(): boolean {
		return this.#loading;
	}

	/** The editor the suggestions follow, once it has changed state. */
	get editor(): Editor | undefined {
		return this.#editor;
	}

	/** Moves the highlight to `index`, wrapping around the list. */
	highlight(index: number): void {
		let count = this.#items.length;
		if (count === 0) return;
		this.#index = ((index % count) + count) % count;
		this.#changed();
	}

	/** Replaces the trigger and query with the item at `index`, the highlighted one by default. */
	pick(index = this.#index): void {
		let item = this.#items[index];
		let range = this.#range;
		if (item === undefined || !range || !this.#editor) return;
		this.#close();
		this.#editor.run((state) => this.options.select(item, { state, range }), "suggest");
	}

	/** Closes the menu until the caret leaves this trigger. */
	dismiss(): void {
		this.#dismissed = this.#range?.from;
		this.#close();
	}

	/** Follows the selection: opens on a trigger before the caret, closes when it leaves. */
	update(editor: Editor): void {
		this.#editor = editor;
		let found = triggerAt(editor.state, this.options.trigger, this.options.startOfBlock ?? false);
		if (!found || samePoint(found.range.from, this.#dismissed)) {
			if (!found) this.#dismissed = undefined;
			if (this.open) this.#close();
			return;
		}
		let { range, query } = found;
		let changed = !this.open || query !== this.#query;
		this.#range = range;
		this.#query = query;
		if (changed) this.#lookUp(query);
		else this.#changed();
	}

	/** Asks for the items matching `query`, dropping the answer to any lookup it replaced. */
	#lookUp(query: string): void {
		this.#lookup?.abort();
		let lookup = new AbortController();
		this.#lookup = lookup;
		let answer = this.options.items(query, { signal: lookup.signal });
		if (!(answer instanceof Promise)) return this.#show(answer);
		this.#loading = true;
		this.#changed();
		answer.then(
			(items) => {
				if (lookup.signal.aborted || !this.open) return;
				this.#show(items);
			},
			() => {
				if (lookup.signal.aborted) return;
				this.#loading = false;
				this.#changed();
			},
		);
	}

	/** Shows `items` with the first highlighted. */
	#show(items: Item[]): void {
		this.#items = items;
		this.#index = 0;
		this.#loading = false;
		this.#changed();
	}

	/** Hides the menu and drops any lookup in flight. */
	#close(): void {
		this.#lookup?.abort();
		this.#range = undefined;
		this.#query = "";
		this.#items = [];
		this.#loading = false;
		this.#changed();
	}

	/** Tells the UI to redraw. */
	#changed(): void {
		this.dispatchEvent(new SuggestionsChangeEvent());
	}
}

/** @returns Whether two points are the same position, `undefined` matching nothing */
function samePoint(a: Point, b: Point | undefined): boolean {
	return b !== undefined && a.offset === b.offset && a.path.join(".") === b.path.join(".");
}

/**
 * @returns The trigger and query before a collapsed caret in a paragraph or heading, the
 * trigger at the start of the block or after whitespace, and the query free of spaces
 */
export function triggerAt(
	state: EditorState,
	trigger: string,
	startOfBlock: boolean,
): { range: SuggestRange; query: string } | undefined {
	if (!isCollapsed(state.selection)) return undefined;
	let to = state.selection.focus;
	let block = textblockAt(state.document, to.path);
	if (!block || block.type === "code") return undefined;
	let text = segmentable(runsOf(block)).slice(0, to.offset);
	let at = text.lastIndexOf(trigger);
	if (at === -1) return undefined;
	if (startOfBlock ? at !== 0 : at > 0 && !/\s/.test(text[at - 1] as string)) return undefined;
	let query = text.slice(at + trigger.length);
	if (/\s/.test(query)) return undefined;
	return { range: { from: { path: to.path, offset: at }, to }, query };
}

/** One entry of the slash menu. */
export interface SlashCommand {
	label: string;
	/** Other words the entry is found by, such as `h1` for a heading. */
	keywords?: string[];
	/** What the entry does to the block, run with the trigger and query already removed. */
	run(state: EditorState): EditorState;
}

/** @returns A slash command that turns the block into `kind` */
function blockCommand(label: string, kind: BlockType, keywords: string[] = []): SlashCommand {
	return { label, keywords, run: (state) => setBlockType(state, kind) };
}

/** @returns A slash command that makes the block an item of a `kind` list */
function listCommand(label: string, kind: ListKind, keywords: string[]): SlashCommand {
	return { label, keywords, run: (state) => toggleList(state, kind) };
}

/** The block types every document supports, for the slash menu. */
export function defaultSlashCommands(): SlashCommand[] {
	return [
		blockCommand("Text", { type: "paragraph" }, ["paragraph"]),
		blockCommand("Heading 1", { type: "heading", level: 1 }, ["h1", "title"]),
		blockCommand("Heading 2", { type: "heading", level: 2 }, ["h2"]),
		blockCommand("Heading 3", { type: "heading", level: 3 }, ["h3"]),
		listCommand("Bulleted list", "bullet", ["ul", "unordered"]),
		listCommand("Numbered list", "ordered", ["ol", "ordered"]),
		listCommand("Checklist", "task", ["todo", "task"]),
		{ label: "Quote", keywords: ["blockquote"], run: (state) => toggleBlockquote(state) },
		blockCommand("Code block", { type: "code" }, ["pre", "snippet"]),
		{ label: "Divider", keywords: ["rule", "hr", "line"], run: insertThematicBreak },
	];
}

/**
 * A slash menu at the start of a paragraph, filtering `commands` by label and keywords as
 * the query is typed. Pass your own list, or extend {@link defaultSlashCommands}.
 *
 * @example slashCommands([...defaultSlashCommands(), { label: "Callout", run: insertCallout }])
 */
export function slashCommands(
	commands: SlashCommand[] = defaultSlashCommands(),
): Suggestions<SlashCommand> {
	return new Suggestions<SlashCommand>({
		trigger: "/",
		startOfBlock: true,
		items(query) {
			let needle = query.toLowerCase();
			return commands.filter((command) =>
				[command.label, ...(command.keywords ?? [])].some((word) =>
					word.toLowerCase().includes(needle),
				),
			);
		},
		select(command, { state, range }) {
			return command.run(deleteBetween(state, range.from, range.to));
		},
	});
}

/** Someone or something a mention names. */
export interface Mention {
	/** The text the mention shows, without the trigger. */
	label: string;
	/** Where the mention links; without it the mention is plain text, as GitHub's `@handle` is. */
	href?: string;
}

/**
 * Mentions: picking an item replaces `@query` with a link to it, which every Markdown
 * renderer draws, or with the plain `@label` for an item without `href`, which a page's
 * cross-reference parse links. `node` writes an inline node instead, such as a pill tag.
 *
 * @example mentions({ items: (query, { signal }) => searchPeople(query, signal) })
 * @example mentions({ items, node: (person) => ({ type: "tag", name: "mention", attributes: { handle: person.label }, children: [], position }) })
 */
export function mentions<Item extends Mention>(options: {
	trigger?: string;
	items: Suggestions.Options<Item>["items"];
	/**
	 * The inline node a pick writes, which the caret steps over and a delete removes whole;
	 * returning `undefined` writes the link or plain `@label` instead.
	 */
	node?(item: Item): Markdown.Inline | undefined;
}): Suggestions<Item> {
	let trigger = options.trigger ?? "@";
	return new Suggestions<Item>({
		trigger,
		items: options.items,
		select(item, { state, range }) {
			let next = deleteBetween(state, range.from, range.to);
			let node = options.node?.(item);
			if (node) return insertText({ ...insertInline(next, node), marks: [] }, " ");
			if (item.href === undefined) return insertText(next, `${trigger}${item.label} `);
			next = insertText(
				{ ...next, marks: [{ type: "link", href: item.href }] },
				`${trigger}${item.label}`,
			);
			return insertText({ ...next, marks: [] }, " ");
		},
	});
}
