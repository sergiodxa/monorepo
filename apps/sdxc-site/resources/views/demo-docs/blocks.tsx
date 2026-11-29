/**
 * The content blocks every docs demo writes its pages with: the kit's headings, code,
 * install lines, asides and field tables with their strings filled in once, so a page
 * reads as its prose and its examples rather than as repeated labels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HeadingLevel } from "@sdxc/ui";
import type { Handle, RemixNode } from "remix/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { font, text, weight } from "@sdxc/u/typography";
import { AnchorHeading, Callout, CodeBlock } from "@sdxc/ui";
import { CodeTabs, FileTree, InstallCommand, PropsTable } from "@sdxc/ui/docs";

/** The copy button's strings on every code block of every demo. */
export const CODE_LABELS: CodeBlock.Labels = { copy: "Copy code", copied: "Copied" };

/** The column headings and disclosure words of every field table. */
export const PROPS_LABELS: PropsTable.Labels = {
	name: "Name",
	type: "Type",
	default: "Default",
	required: "Required",
	description: "Description",
	yes: "Required",
	no: "Optional",
	showChildren: "Show child fields",
	hideChildren: "Hide child fields",
};

/** The visible name of each kind of aside. */
const CALLOUT_LABELS: Record<Callout.Kind, string> = {
	note: "Note",
	tip: "Tip",
	warning: "Warning",
	danger: "Danger",
};

namespace Heading {
	export interface Props {
		/** The fragment the heading answers to, which the page's `toc` lists. */
		id: string;
		/** @default 2 */
		level?: HeadingLevel;
		/** Sets the heading in the monospace face, for a name a reader types. */
		mono?: boolean;
		children: string;
	}
}

/** A section heading with its `#` link, named after its own text for a screen reader. */
export function Heading(handle: Handle<Heading.Props>) {
	return () => {
		let { children, id, level = 2, mono = false } = handle.props;
		return (
			<AnchorHeading
				id={id}
				level={level}
				linkLabel={`Link to ${children}`}
				mix={mono ? [font("mono"), raw({ letterSpacing: "-0.01em" })] : []}
			>
				{children}
			</AnchorHeading>
		);
	};
}

namespace Code {
	export interface Props {
		code: string;
		language?: string;
		/** The file the code belongs in, or "Terminal". */
		title?: string;
		highlight?: number[];
		add?: number[];
		remove?: number[];
	}
}

/** A titled code block with the demos' copy strings. */
export function Code(handle: Handle<Code.Props>) {
	return () => {
		let { title, ...rest } = handle.props;
		return (
			<CodeBlock {...rest} labels={CODE_LABELS}>
				{title === undefined ? undefined : <CodeTitle>{title}</CodeTitle>}
			</CodeBlock>
		);
	};
}

namespace CodeTitle {
	export interface Props {
		children: string;
	}
}

/** The header naming the file a block belongs in, or "Terminal", with the copy button. */
export function CodeTitle(handle: Handle<CodeTitle.Props>) {
	return () => (
		<CodeBlock.Header>
			<CodeBlock.Title>{handle.props.children}</CodeBlock.Title>
			<CodeBlock.Copy />
		</CodeBlock.Header>
	);
}

namespace Install {
	export interface Props {
		packages: string[];
		dev?: boolean;
		/** The manager the reader picked on another page, read from their cookie. */
		selected?: string;
	}
}

/** An install line in every package manager, remembered across the demo's pages. */
export function Install(handle: Handle<Install.Props>) {
	return () => (
		<InstallCommand
			{...handle.props}
			persist="cookie"
			labels={CODE_LABELS}
			aria-label="Package manager"
		>
			Terminal
		</InstallCommand>
	);
}

namespace Aside {
	export interface Props {
		kind: Callout.Kind;
		/** A specific heading in place of the kind's name. */
		title?: string;
		/** One paragraph of inline content, set as a single paragraph so inline code stays in its line. */
		children: RemixNode;
	}
}

/** A note, tip, warning or danger, labelled with its kind. */
export function Aside(handle: Handle<Aside.Props>) {
	return () => {
		let { children, kind, title } = handle.props;
		return (
			<Callout kind={kind} aria-label={title ? `${CALLOUT_LABELS[kind]}: ${title}` : undefined}>
				<Callout.Title>{title ?? CALLOUT_LABELS[kind]}</Callout.Title>
				<p>{children}</p>
			</Callout>
		);
	};
}

/**
 * One option or API field a demo documents, following a JSON Schema property: `default` is
 * the serialized default and `children` the properties of an object or array item.
 */
export interface Field {
	name: string;
	type: string;
	default?: string;
	required?: boolean;
	description?: RemixNode;
	children?: readonly Field[];
}

namespace Fields {
	export interface Props {
		rows: readonly Field[];
		/** Names the table for a reader who reaches it without the heading above it. */
		label: string;
	}
}

/** A table of options or API fields whose nested fields fold under their parent. */
export function Fields(handle: Handle<Fields.Props>) {
	return () => (
		<PropsTable
			items={handle.props.rows}
			childrenOf={(field) => field.children}
			labels={PROPS_LABELS}
			aria-label={handle.props.label}
		>
			{(field) => (
				<PropsTable.Row
					key={field.name}
					name={field.name}
					type={field.type}
					default={field.default}
					required={field.required}
				>
					{field.description}
				</PropsTable.Row>
			)}
		</PropsTable>
	);
}

/** A file or directory a demo's project layout shows; `"…"` stands for entries left out. */
export type FileEntry =
	| "…"
	| {
			name: string;
			/** A few muted words after the name saying what the entry is for. */
			comment?: string;
			/** The entry the surrounding page is about. */
			highlight?: boolean;
			/** A directory folded until opened. */
			collapsed?: boolean;
			/** A directory's entries; an entry with any, even none, is a directory. */
			children?: readonly FileEntry[];
	  };

namespace Files {
	export interface Props {
		entries: readonly FileEntry[];
		/** Names the tree for assistive technology. */
		label: string;
		/** The project or directory the tree shows, drawn above it. */
		title?: string;
	}
}

/** A project layout, every entry with `children` drawn as a directory and `"…"` as a gap. */
export function Files(handle: Handle<Files.Props>) {
	return () => {
		let { entries, label, title } = handle.props;
		return (
			<FileTree>
				{title ? <FileTree.Title>{title}</FileTree.Title> : null}
				<FileTree.List
					aria-label={label}
					items={entries}
					childrenOf={(entry) => (entry === "…" ? undefined : entry.children)}
				>
					{(entry, index) => {
						if (entry === "…")
							return <FileTree.More key={`more-${index}`} aria-label="More files" />;
						if (entry.children) {
							return (
								<FileTree.Directory
									key={entry.name}
									name={entry.name}
									highlight={entry.highlight}
									collapsed={entry.collapsed}
								>
									{entry.comment}
								</FileTree.Directory>
							);
						}
						return (
							<FileTree.File key={entry.name} name={entry.name} highlight={entry.highlight}>
								{entry.comment}
							</FileTree.File>
						);
					}}
				</FileTree.List>
			</FileTree>
		);
	};
}

namespace LanguageTabs {
	export interface Props {
		/** One snippet per language, keyed by the language's tab value. */
		tabs: Array<{ label: string; value: string; code: string; language: string; title?: string }>;
		/**
		 * Every set with this key switches together, and the browser remembers the choice for
		 * the demo's other pages once the page's script has loaded.
		 */
		syncKey: string;
		"aria-label": string;
	}
}

/** The same example in several languages, synced across the page and remembered locally. */
export function LanguageTabs(handle: Handle<LanguageTabs.Props>) {
	return () => {
		let { syncKey, tabs } = handle.props;
		return (
			<CodeTabs syncKey={syncKey} persist="local" selected={tabs[0]?.value}>
				<CodeTabs.List aria-label={handle.props["aria-label"]}>
					{tabs.map((tab) => (
						<CodeTabs.Tab key={tab.value} value={tab.value}>
							{tab.label}
						</CodeTabs.Tab>
					))}
				</CodeTabs.List>
				<CodeTabs.Panels>
					{tabs.map((tab) => (
						<CodeTabs.Panel key={tab.value} value={tab.value}>
							<CodeBlock code={tab.code} language={tab.language} labels={CODE_LABELS}>
								{tab.title === undefined ? undefined : <CodeTitle>{tab.title}</CodeTitle>}
							</CodeBlock>
						</CodeTabs.Panel>
					))}
				</CodeTabs.Panels>
			</CodeTabs>
		);
	};
}

namespace Signature {
	export interface Props {
		/** The call as a reader types it, such as `addDays(date, amount)`. */
		code: string;
		/** What it returns, drawn after an arrow. */
		returns: string;
	}
}

/**
 * A function's signature on one line with what it returns, set in the monospace face, so a
 * reference reads as the calls a reader types.
 */
export function Signature(handle: Handle<Signature.Props>) {
	return () => (
		<p
			data-not-typeset=""
			mix={[
				raw({ marginBlock: "var(--ui-typeset-flow, 1rem) 0", marginInline: 0 }),
				hstack({ gap: 2, align: "baseline" }),
				raw({
					flexWrap: "wrap",
					padding: "0.625rem 0.875rem",
					borderRadius: "var(--ui-radius-md, 0.375rem)",
					backgroundColor: "var(--ui-neutral-bg-tint)",
					boxShadow: "inset 0 0 0 1px var(--ui-neutral-border)",
					overflowWrap: "anywhere",
				}),
				font("mono"),
				text("sm"),
			]}
		>
			<code mix={[fg("neutral.emphasis"), weight("medium")]}>{handle.props.code}</code>
			<span aria-hidden="true" mix={[fg("neutral.muted")]}>
				→
			</span>
			<span mix={[visuallyHidden()]}>returns</span>
			<code mix={[fg("brand")]}>{handle.props.returns}</code>
		</p>
	);
}
