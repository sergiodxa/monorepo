/**
 * The reference table a docs page prints for props, options, fields or a request body:
 * name, type, default, required and description, with nested fields behind a native
 * disclosure that expands in place. In a narrow column each row stacks into a card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";
import { font, text, weight } from "@sdxc/u/typography";

import type { CSSStyles } from "../utils/css-styles.js";

import { itemKey } from "../utils/item-key.js";

/** Container the table queries, so it stacks by the width it is given rather than the viewport. */
const CONTAINER = "ui-props-table";

/** The container width at or under which rows stack into cards. */
const STACK_BELOW = "36rem";

/** Muted ink for column labels, empty cells and the disclosure. */
const MUTED = "var(--ui-neutral-fg-muted)";

/** Every column a row draws, the Default column included even where CSS hides it. */
const COLUMN_COUNT = 5;

/** Matches a table level none of whose own rows has a default to show. */
const NO_DEFAULTS = '&:not(:has(> tbody > tr > td[data-cell="default"]:not([data-empty])))';

/** Hairline between rows. */
const RULE = "1px solid var(--ui-neutral-border)";

/**
 * Prop types for {@link PropsTable} and its row part.
 */
export namespace PropsTable {
	/** Every string the table prints; the library ships no copy of its own. */
	export interface Labels {
		name: string;
		type: string;
		default: string;
		required: string;
		description: string;
		/** The cell value of a required field, such as "Yes" or "Required". */
		yes: string;
		/** The cell value of an optional field, such as "No" or "Optional". */
		no: string;
		/** The closed disclosure's summary, such as "Show child parameters". */
		showChildren: string;
		/** The open disclosure's summary, such as "Hide child parameters". Defaults to `showChildren`. */
		hideChildren?: string;
	}

	/**
	 * Native `<div>` attributes plus the fields to document, drawn one {@link PropsTable.Row}
	 * per item by the render function given as children.
	 *
	 * @template T The caller's own record for one field.
	 */
	export interface Props<T> extends Omit<TagProps<"div">, "children"> {
		items: readonly T[];
		/** Draws one field as a {@link PropsTable.Row}, at every depth of the tree. */
		children: (item: T, index: number) => RemixNode;
		/**
		 * The fields nested under `item`, such as an object's properties; a field with any
		 * opens them in place behind a disclosure under its row.
		 */
		childrenOf?: (item: T) => readonly T[] | undefined;
		labels: Labels;
		/** Names the table for a reader who reaches it without the heading above it. */
		"aria-label"?: string;
	}

	/**
	 * One documented field, following a JSON Schema property: `type` reads as written,
	 * `default` is the serialized default and `required` whether the parent's `required`
	 * list names it. The description is the children.
	 */
	export interface RowProps extends TagProps<"tr"> {
		name: string;
		type: string;
		default?: string;
		required?: boolean;
	}

	/** What the table shares with every row it draws, at every depth. */
	export interface Context {
		labels: Labels;
		render: (item: unknown, index: number) => RemixNode;
		childrenOf: ((item: unknown) => readonly unknown[] | undefined) | undefined;
	}
}

/**
 * Renders the table inside a box that is its own size container. Above 36rem it reads as
 * five columns, the Default column drawn only at a level where a row has a default; at or
 * below, each row stacks with the column label before each value.
 *
 * @param handle Runtime handle carrying the table's props.
 * @returns The render function producing the table.
 * @template T The caller's own record for one field.
 * @example
 * <PropsTable aria-label={t("props")} labels={labels} items={fields} childrenOf={(field) => field.children}>
 * 	{(field) => <PropsTable.Row key={field.name} name={field.name} type={field.type} default={field.default}>{field.description}</PropsTable.Row>}
 * </PropsTable>
 */
export function PropsTable<T>(handle: Handle<PropsTable.Props<T>, PropsTable.Context>) {
	return () => {
		let { "aria-label": label, childrenOf, children, items, labels, mix, ...rest } = handle.props;
		handle.context.set({
			labels,
			render: children as PropsTable.Context["render"],
			childrenOf: childrenOf as PropsTable.Context["childrenOf"],
		});

		return (
			<div
				{...rest}
				data-slot="props-table"
				mix={mergeMix([container(CONTAINER), raw({ minInlineSize: 0, overflowX: "auto" })], mix)}
			>
				<RowsTable items={items} label={label} nested={false} />
			</div>
		);
	};
}

/**
 * The table's shared values, or `undefined` for a row drawn outside a table, which then
 * renders its cells with no column labels.
 *
 * @param handle The part's handle.
 * @returns What the nearest table shares.
 */
function readTable<P>(handle: Handle<P>): PropsTable.Context | undefined {
	return handle.context.get(PropsTable) as PropsTable.Context | undefined;
}

/** Props for {@link RowsTable}. */
interface RowsTableProps {
	items: readonly unknown[];
	label: string | undefined;
	/** A nested table hides its header row visually; screen readers still read its columns. */
	nested: boolean;
}

/**
 * One level of rows: the header, then every item drawn by the table's render function inside
 * a {@link RowScope} that hands its row the fields nested under it.
 */
function RowsTable(handle: Handle<RowsTableProps>) {
	return () => {
		let { items, label, nested } = handle.props;
		let table = readTable(handle);
		if (!table) return null;
		let { childrenOf, labels, render } = table;
		let columns = [
			{ key: "name", text: labels.name },
			{ key: "type", text: labels.type },
			{ key: "default", text: labels.default },
			{ key: "required", text: labels.required },
			{ key: "description", text: labels.description },
		];

		return (
			<table aria-label={label} data-not-typeset="" mix={[text("sm"), tableRules(nested)]}>
				<thead mix={nested ? [visuallyHidden()] : []}>
					<tr>
						{columns.map((column) => (
							<th key={column.key} scope="col" data-column={column.key}>
								{column.text}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{items.map((item, index) => {
						let node = render(item, index);
						return (
							<RowScope key={itemKey(node, index)} nested={childrenOf?.(item) ?? []}>
								{node}
							</RowScope>
						);
					})}
				</tbody>
			</table>
		);
	};
}

namespace RowScope {
	export interface Props {
		nested: readonly unknown[];
		children?: RemixNode;
	}
}

/** Hands the row drawn inside it the fields nested under its item. */
function RowScope(handle: Handle<RowScope.Props, readonly unknown[]>) {
	return () => {
		handle.context.set(handle.props.nested);
		return <>{handle.props.children}</>;
	};
}

/**
 * One field's row: the name as the row header, the type, the default (a dash when it has
 * none), whether it is required and the description. A field with nested fields is followed
 * by a row spanning every column holding a `<details>` with the next level.
 *
 * @param handle Runtime handle carrying the field and the row's attributes.
 * @returns The render function producing the row, and the nested level's row when it has one.
 */
PropsTable.Row = function PropsTableRow(handle: Handle<PropsTable.RowProps>) {
	return () => {
		let { children, default: fallback, name, required, type, ...rest } = handle.props;
		let table = readTable(handle);
		let labels = table?.labels;
		let nested = (handle.context.get(RowScope) as readonly unknown[] | undefined) ?? [];

		return (
			<>
				<tr {...rest} data-slot="props-table-row" data-row="">
					<th scope="row" data-cell="name">
						<code mix={[font("mono"), weight("semibold")]}>{name}</code>
					</th>
					<td data-cell="type" data-label={labels?.type}>
						<code mix={[font("mono")]}>{type}</code>
					</td>
					<td
						data-cell="default"
						data-label={labels?.default}
						data-empty={fallback === undefined ? "" : undefined}
					>
						{fallback === undefined ? "—" : <code mix={[font("mono")]}>{fallback}</code>}
					</td>
					<td
						data-cell="required"
						data-label={labels?.required}
						data-required={required ? "" : undefined}
					>
						{required ? labels?.yes : labels?.no}
					</td>
					<td data-cell="description" data-label={labels?.description}>
						{children}
					</td>
				</tr>
				{labels && nested.length > 0 ? (
					<tr data-children="">
						<td colSpan={COLUMN_COUNT}>
							<details>
								<summary>
									<span data-summary="closed">{labels.showChildren}</span>
									<span data-summary="open">{labels.hideChildren ?? labels.showChildren}</span>
								</summary>
								<RowsTable items={nested} label={name} nested />
							</details>
						</td>
					</tr>
				) : null}
			</>
		);
	};
};

/**
 * Every rule a table level follows, in one block so the stacked layout's `display`
 * overrides resolve by specificity. Child selectors keep each level's rules off the
 * tables nested inside it, which answer to their own container query.
 *
 * @param nested Whether this level sits inside a parent row's disclosure.
 */
function tableRules(nested: boolean) {
	let stacked: CSSStyles = {
		"& > thead": { display: "none" },
		"&, & > tbody, & > tbody > tr, & > tbody > tr > :is(th, td)": { display: "block" },
		"& > tbody > tr[data-row]": { paddingBlock: "0.75rem", borderBlockStart: RULE },
		"& > tbody > tr[data-children]": { borderBlockStart: 0 },
		"& > tbody > tr > :is(th, td)": {
			borderBlockStart: 0,
			paddingBlock: "0.125rem",
			paddingInline: 0,
		},
		"& > tbody > tr > td[data-label]": {
			minInlineSize: 0,
			maxInlineSize: "none",
			display: "grid",
			gridTemplateColumns: "minmax(5.5rem, 30%) minmax(0, 1fr)",
			columnGap: "0.75rem",
		},
		"& > tbody > tr > td[data-label]::before": { content: "attr(data-label)", color: MUTED },
		'& > tbody > tr > td[data-cell="description"]': {
			display: "block",
			paddingBlockStart: "0.375rem",
		},
		'& > tbody > tr > td[data-cell="description"]::before': { content: "none" },
		"& > tbody > tr > td[colspan]": { paddingBlock: 0 },
	};

	return raw({
		inlineSize: "100%",
		borderCollapse: "collapse",
		textAlign: "start",
		color: "var(--ui-neutral-fg)",
		"& > thead > tr > th": {
			paddingBlock: "0.5rem",
			paddingInline: "0.75rem",
			textAlign: "start",
			fontWeight: 600,
			color: MUTED,
			borderBlockEnd: RULE,
			whiteSpace: "nowrap",
		},
		"& > tbody > tr > :is(th, td)": {
			paddingBlock: "0.625rem",
			paddingInline: "0.75rem",
			verticalAlign: "top",
			textAlign: "start",
			fontWeight: "inherit",
			borderBlockStart: RULE,
			overflowWrap: "anywhere",
		},
		"& > :is(thead, tbody) > tr > :is(th, td):first-child": {
			paddingInlineStart: nested ? "0.75rem" : 0,
		},
		'& > tbody > tr > th[data-cell="name"]': {
			color: "var(--ui-neutral-fg-emphasis)",
			minInlineSize: "7rem",
		},
		'& > tbody > tr > td[data-cell="type"]': { minInlineSize: "7rem", maxInlineSize: "16rem" },
		'& > tbody > tr > td[data-cell="default"]': { minInlineSize: "7rem" },
		'& > tbody > tr > td[data-cell="description"]': { minInlineSize: "12rem" },
		'& > tbody > tr > td[data-cell="required"][data-required]': {
			color: "var(--ui-warning-fg)",
			fontWeight: 500,
		},
		"& [data-empty]": { color: MUTED },
		"& > tbody > tr[data-children] > td": { borderBlockStart: 0, paddingBlockStart: 0 },
		"& > tbody > tr[data-children] > td > details": {
			borderInlineStart: RULE,
			marginInlineStart: "0.25rem",
		},
		"& > tbody > tr[data-children] > td > details > summary": {
			paddingBlock: "0.25rem",
			paddingInline: "0.75rem",
			cursor: "pointer",
			color: "var(--ui-brand-fg)",
			fontWeight: 500,
			"&:focus-visible": { outline: "2px solid var(--ui-brand-ring)", borderRadius: "0.25rem" },
		},
		'& > tbody > tr[data-children] > td > details > summary > [data-summary="open"]': {
			display: "none",
		},
		'& > tbody > tr[data-children] > td > details[open] > summary > [data-summary="open"]': {
			display: "inline",
		},
		'& > tbody > tr[data-children] > td > details[open] > summary > [data-summary="closed"]': {
			display: "none",
		},
		[`@container ${CONTAINER} (max-width: ${STACK_BELOW})`]: stacked,
		[`${NO_DEFAULTS} > thead > tr > th[data-column="default"], ${NO_DEFAULTS} > tbody > tr > td[data-cell="default"]`]:
			{ display: "none" },
	});
}
