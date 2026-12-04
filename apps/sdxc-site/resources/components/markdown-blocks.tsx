/**
 * The markdown nodes and tags that draw as `@sdxc/ui` docs blocks: fences as `CodeBlock`,
 * `code-tabs` and `install-command` as synced `CodeTabs`, GitHub alerts as `Callout` and
 * the `files` tags as `FileTree`. Each one maps what a content file wrote onto those props.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixElement, RemixNode } from "remix/component";

import { Callout, CodeBlock } from "@sdxc/ui";
import { CodeTabs, FileTree, InstallCommand } from "@sdxc/ui/docs";

import type { RememberedTabKey } from "~/app/services/remembered-tabs";
import type { MarkdownProps } from "~/resources/components/markdown-props";

import { parseInstallCommand } from "~/app/services/install-command";
import {
	PACKAGE_MANAGER_KEY,
	REMEMBERED_TAB_KEYS,
	REMEMBERED_TABS,
	rememberedTab,
} from "~/app/services/remembered-tabs";
import { CODE_LABELS, TERMINAL_TITLE } from "~/resources/components/docs-labels";

/** The kind and label each GitHub alert kind draws as; the two `Callout` lacks borrow a kind. */
const ALERT_KINDS: Record<string, { kind: Callout.Kind; label: string }> = {
	note: { kind: "note", label: "Note" },
	tip: { kind: "tip", label: "Tip" },
	important: { kind: "note", label: "Important" },
	warning: { kind: "warning", label: "Warning" },
	caution: { kind: "danger", label: "Caution" },
};

/** What an alert of an unknown kind draws as. */
const DEFAULT_ALERT = { kind: "note", label: "Note" } satisfies {
	kind: Callout.Kind;
	label: string;
};

namespace RememberedTabsScope {
	export interface Props {
		/** The request's `Cookie` header, which remembered strips render their choice from. */
		cookie: string | null | undefined;
		children: RemixNode;
	}
}

/**
 * Publishes the request's cookies to every strip rendered beneath it, so a strip written
 * inside a markdown document opens on the reader's choice without the document passing props.
 */
export function RememberedTabsScope(handle: Handle<RememberedTabsScope.Props, string | undefined>) {
	return () => {
		handle.context.set(handle.props.cookie ?? undefined);
		return handle.props.children;
	};
}

namespace Fence {
	export interface Props extends MarkdownProps {
		content: string;
		language?: string;
		/** Runs the markdown pass already painted, read as unknown because any plugin may set it. */
		tokens?: unknown;
		/** The header; a fence's `path` wins over its `title` when it wrote both. */
		title?: unknown;
		path?: unknown;
		highlight?: unknown;
		add?: unknown;
		remove?: unknown;
		/** One painted row per source line, present when the fence's annotation marked lines. */
		lines?: unknown;
	}
}

/**
 * Draws every fenced code block. `{% title="…" %}` names the file, and lines are marked
 * either by the painted rows of `highlight="2-3" numbers diff` or by `highlight`, `add` and
 * `remove` lists (`{% highlight={[2, 3]} %}`); a malformed value is dropped rather than
 * thrown, so a typo in one annotation never takes the page down.
 */
export function Fence(handle: Handle<Fence.Props>) {
	return () => {
		let { add, content, highlight, language, lines, path, remove, title, tokens } = handle.props;

		let heading = stringOf(path) ?? stringOf(title) ?? shellTitle(language);
		let painted = paintedLines(lines);
		return (
			<CodeBlock
				code={painted?.code ?? content}
				language={language}
				tokens={painted?.tokens ?? tokenList(tokens)}
				highlight={painted?.highlight ?? lineList(highlight)}
				add={painted?.add ?? lineList(add)}
				remove={painted?.remove ?? lineList(remove)}
				lineNumbers={painted?.lineNumbers}
				labels={CODE_LABELS}
			>
				{heading === undefined ? undefined : (
					<CodeBlock.Header>
						<CodeBlock.Title>{heading}</CodeBlock.Title>
						<CodeBlock.Copy />
					</CodeBlock.Header>
				)}
			</CodeBlock>
		);
	};
}

/** Languages whose fences are commands typed at a prompt, which read as a terminal. */
const SHELL_LANGUAGES = new Set(["bash", "sh", "shell", "zsh", "console"]);

/** "Terminal" for an untitled shell fence, so the header names where the lines are typed. */
function shellTitle(language: string | undefined): string | undefined {
	return language && SHELL_LANGUAGES.has(language.toLowerCase()) ? TERMINAL_TITLE : undefined;
}

/** A string attribute, or nothing for any other value. */
function stringOf(value: unknown): string | undefined {
	return typeof value === "string" ? value : undefined;
}

/** A list of line numbers, or nothing when the attribute holds anything else. */
function lineList(value: unknown): number[] | undefined {
	if (!Array.isArray(value)) return undefined;
	return value.every((line) => typeof line === "number") ? value : undefined;
}

/** A fence's painted rows as the block's props: the code without diff markers, and each mark's lines. */
interface PaintedLines {
	code: string;
	tokens: CodeBlock.Token[];
	highlight: number[];
	add: number[];
	remove: number[];
	lineNumbers: boolean;
}

/**
 * The rows a fence's `highlight`, `numbers` or `diff` annotation painted, or nothing when the
 * fence marked no lines that way. The code is rebuilt from the rows, so a diff's `+` and `-`
 * markers become marks instead of text a reader copies.
 */
function paintedLines(value: unknown): PaintedLines | undefined {
	if (!Array.isArray(value) || value.length === 0) return undefined;
	if (!value.every(isPaintedLine)) return undefined;

	let painted: PaintedLines = {
		code: "",
		tokens: [],
		highlight: [],
		add: [],
		remove: [],
		lineNumbers: false,
	};
	value.forEach((line, index) => {
		if (index > 0) painted.tokens.push({ type: "plain", value: "\n" });
		painted.tokens.push(...line.tokens);
		if (line.highlighted === true) painted.highlight.push(index + 1);
		if (line.diff === "added") painted.add.push(index + 1);
		if (line.diff === "removed") painted.remove.push(index + 1);
		if (line.number !== undefined) painted.lineNumbers = true;
	});
	painted.code = painted.tokens.map((token) => token.value).join("");
	return painted;
}

/** Whether one row has the `{ tokens, number?, highlighted?, diff? }` shape the painter writes. */
function isPaintedLine(
	value: unknown,
): value is { tokens: CodeBlock.Token[]; number?: number; highlighted?: true; diff?: string } {
	if (typeof value !== "object" || value === null) return false;
	let candidate = value as { tokens?: unknown };
	return Array.isArray(candidate.tokens) && candidate.tokens.every(isToken);
}

/** Painted runs, or nothing when the field is missing or malformed so the block paints itself. */
function tokenList(value: unknown): CodeBlock.Token[] | undefined {
	if (!Array.isArray(value) || value.length === 0) return undefined;
	return value.every(isToken) ? value : undefined;
}

/** Whether one run has the `{ type, value }` shape every painter writes. */
function isToken(value: unknown): value is CodeBlock.Token {
	if (typeof value !== "object" || value === null) return false;
	let candidate = value as { type?: unknown; value?: unknown };
	return typeof candidate.type === "string" && typeof candidate.value === "string";
}

namespace CodeTabsTag {
	export interface Props extends MarkdownProps {
		/** The remembered choice the strip shares with every other strip naming it, site-wide. */
		name?: RememberedTabKey;
	}

	export interface TabProps extends MarkdownProps {
		label: string;
		/** Marks the tab an unnamed strip opens on. */
		selected?: boolean;
	}
}

/**
 * Draws the `code-tabs` tag from the `code-tab` tags inside it. A named strip syncs with
 * every strip naming the same key and opens on the choice the reader's cookie remembers;
 * an unnamed one opens on the tab the author marked `selected`. With neither, or a value no
 * tab has, the strip opens on its first tab, checked in the server HTML.
 */
export function CodeTabsTag(handle: Handle<CodeTabsTag.Props>) {
	return () => {
		let { children, name } = handle.props;
		let tabs = elementsOf(children).filter((element) => element.type === CodeTabTag);
		let authored = tabs.find((tab) => tab.props.selected === true);
		let named = name !== undefined && REMEMBERED_TAB_KEYS.includes(name) ? name : undefined;
		let labels = tabs.map((tab) => String(tab.props.label));
		let preferred = named
			? rememberedTab(handle.context.get(RememberedTabsScope), named)
			: authored && String(authored.props.label);
		let selected = preferred !== undefined && labels.includes(preferred) ? preferred : labels[0];

		return (
			<CodeTabs syncKey={named} persist={named ? "cookie" : undefined} selected={selected}>
				<CodeTabs.List aria-label={named ? REMEMBERED_TABS[named].label : "Code examples"}>
					{tabs.map((tab) => (
						<CodeTabs.Tab key={String(tab.props.label)} value={String(tab.props.label)}>
							{String(tab.props.label)}
						</CodeTabs.Tab>
					))}
				</CodeTabs.List>
				<CodeTabs.Panels>
					{tabs.map((tab) => (
						<CodeTabs.Panel key={String(tab.props.label)} value={String(tab.props.label)}>
							{tab.props.children as RemixNode}
						</CodeTabs.Panel>
					))}
				</CodeTabs.Panels>
			</CodeTabs>
		);
	};
}

/**
 * One `code-tab`, which its strip reads rather than renders; outside a strip it draws its
 * content, so a stray tab loses its label rather than its code.
 */
export function CodeTabTag(handle: Handle<CodeTabsTag.TabProps>) {
	return () => handle.props.children;
}

namespace InstallCommandTag {
	export interface Props extends MarkdownProps {
		/** The command as authored, in npm's spelling. */
		command: string;
	}
}

/**
 * Draws the `install-command` tag as every package manager's spelling of the line, opened
 * on the manager the reader picked last. A line no other manager spells the same way, such
 * as a global install, prints as written.
 */
export function InstallCommandTag(handle: Handle<InstallCommandTag.Props>) {
	return () => {
		let { command } = handle.props;
		let parsed = parseInstallCommand(command);

		if (parsed === null) {
			return (
				<CodeBlock code={command} language="sh" labels={CODE_LABELS}>
					<CodeBlock.Header>
						<CodeBlock.Title>{TERMINAL_TITLE}</CodeBlock.Title>
						<CodeBlock.Copy />
					</CodeBlock.Header>
				</CodeBlock>
			);
		}

		return (
			<InstallCommand
				packages={parsed.packages}
				dev={parsed.dev}
				persist="cookie"
				selected={rememberedTab(handle.context.get(RememberedTabsScope), PACKAGE_MANAGER_KEY)}
				labels={CODE_LABELS}
				aria-label={REMEMBERED_TABS[PACKAGE_MANAGER_KEY].label}
			>
				{TERMINAL_TITLE}
			</InstallCommand>
		);
	};
}

/**
 * Draws a GitHub `> [!KIND]` alert as a callout. `IMPORTANT` reads as a note and `CAUTION`
 * as a danger, each keeping its own label, and an unknown kind draws as a note.
 */
export function AlertTag(handle: Handle<MarkdownProps>) {
	return () => {
		let { children, kind } = handle.props;
		let { kind: calloutKind, label } =
			(typeof kind === "string" ? ALERT_KINDS[kind] : undefined) ?? DEFAULT_ALERT;

		return (
			<Callout kind={calloutKind}>
				<Callout.Title>{label}</Callout.Title>
				{children}
			</Callout>
		);
	};
}

namespace FilesTag {
	export interface Props extends MarkdownProps {
		/** What the layout is of, drawn above the tree. */
		title?: string;
	}

	export interface EntryProps extends MarkdownProps {
		name: string;
	}
}

/** Draws the `files` tag as a tree built from the `folder` and `file` tags inside it. */
export function FilesTag(handle: Handle<FilesTag.Props>) {
	return () => {
		let { children, title } = handle.props;

		return (
			<FileTree>
				{title ? <FileTree.Title>{title}</FileTree.Title> : null}
				<FileTree.List
					aria-label={title ?? "Project layout"}
					items={entriesOf(children)}
					childrenOf={(entry) =>
						entry.type === FolderTag ? entriesOf(entry.props.children) : undefined
					}
				>
					{(entry, index) => {
						let name = String(entry.props.name);
						if (entry.type === FolderTag) {
							return <FileTree.Directory key={`${index}-${name}`} name={name} />;
						}
						return <FileTree.File key={`${index}-${name}`} name={name} />;
					}}
				</FileTree.List>
			</FileTree>
		);
	};
}

/** One `folder`, which its tree reads rather than renders; it draws nothing on its own. */
export function FolderTag(_handle: Handle<FilesTag.EntryProps>) {
	return () => null;
}

/** One `file`, which its tree reads rather than renders; it draws nothing on its own. */
export function FileTag(_handle: Handle<FilesTag.EntryProps>) {
	return () => null;
}

/** The `folder` and `file` tags one level of a tree wrote, in order. */
function entriesOf(children: unknown): RemixElement[] {
	return elementsOf(children).filter(
		(element) => element.type === FolderTag || element.type === FileTag,
	);
}

/**
 * The elements a tag's rendered children hold, in order. The whitespace between two tags
 * carries nothing a reader sees, so only elements are kept.
 */
function elementsOf(children: unknown): RemixElement[] {
	if (Array.isArray(children)) return children.flatMap((child: unknown) => elementsOf(child));
	if (typeof children === "object" && children !== null && "$rmx" in children) {
		return [children as RemixElement];
	}
	return [];
}
