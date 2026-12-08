/**
 * A text field with a styled suggestion list under it, for a "Where are you going?" box or an
 * address field. The server renders a plain input with a native `<datalist>`, and the
 * {@link AutocompleteSync} island upgrades it to a combobox over a filtered, iconed listbox.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, mergeMix, raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { pb, pi } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { text, truncate } from "@sdxc/u/typography";

import { autocomplete } from "../mixins/autocomplete.js";
import { floatingSurface, surfaceInset } from "../styles/floating-surface.js";
import { itemKey } from "../utils/item-key.js";
import { warnIfNoAccessibleLabel } from "../utils/warn-if-no-accessible-name.js";

import { Input } from "./input.js";

export { AUTOCOMPLETE_SELECT_EVENT } from "../mixins/autocomplete.js";
export type { AutocompleteSelectDetail } from "../mixins/autocomplete.js";

/** What an {@link Autocomplete.Empty} says when the caller names nothing. */
const DEFAULT_EMPTY_LABEL = "No matches";

/** Prop types for {@link Autocomplete} and its parts. */
export namespace Autocomplete {
	/**
	 * Every native `<input>` attribute but the ones the combobox owns, which land on the field;
	 * `mix` styles the wrapper around the field and its list. The field's type size and height
	 * read `--ui-autocomplete-font-size` and `--ui-autocomplete-block-size`, set on any ancestor.
	 */
	export interface Props extends Omit<
		TagProps<"input">,
		"type" | "list" | "role" | "mix" | "value" | "color"
	> {
		/** The field's `id`, from which every other id the autocomplete needs derives. */
		id: string;
		/** The field's accessible name; pass `aria-labelledby` instead to point at a visible label. */
		label?: string;
		/**
		 * An {@link Autocomplete.List} of suggestions, with an {@link Autocomplete.Heading} and an
		 * {@link Autocomplete.Empty} drawn in the same popup.
		 */
		children?: RemixNode;
		/** Names a hidden field carrying the picked option's `value`, emptied once the text is edited. */
		valueName?: string;
		/**
		 * `"field"` draws the bordered input; `"bare"` drops its border, background, padding and focus
		 * ring, for a field set inside a pill that draws them with `:focus-within`.
		 * @default "field"
		 */
		variant?: "field" | "bare";
		/** Styling for the wrapper. */
		mix?: TagProps<"div">["mix"];
	}

	/** Every native `<div>` attribute. */
	export interface PartProps extends TagProps<"div"> {}

	/**
	 * The suggestions, drawn one {@link Autocomplete.Option} per item by the render function
	 * given as children, in the order the list shows them.
	 *
	 * @template T The caller's own record for one suggestion.
	 */
	export interface ListProps<T> {
		items: readonly T[];
		/** Draws one suggestion as an {@link Autocomplete.Option}. */
		children: (item: T, index: number) => RemixNode;
	}

	/**
	 * One suggestion: what the hidden field submits, what the field shows, and how it reads,
	 * with a glyph drawn before the label, such as an icon from `@sdxc/icons`, as children.
	 */
	export interface OptionProps {
		/** Submitted through `valueName` when picked, such as a place id. */
		value: string;
		/** Shown in the list and written into the field when picked. */
		label: string;
		/** A second line under the label, also searched as the reader types. */
		description?: string;
		children?: RemixNode;
	}

	/** What the field shares with its list. */
	export interface Context {
		id: string;
		label: string | undefined;
		labelledBy: string | undefined;
	}
}

/**
 * Renders the field, a hidden popup holding its {@link Autocomplete.List} (and any
 * {@link Autocomplete.Heading} and {@link Autocomplete.Empty}) and the island that swaps the
 * native datalist for that list. Picking fires `change` and an `autocomplete-select` event on
 * the field with `{ value, label }`; Enter on an option never submits the form.
 *
 * @example
 * <Autocomplete id="where" name="where" label="Where to?" valueName="placeId">
 * 	<Autocomplete.Heading>Suggested destinations</Autocomplete.Heading>
 * 	<Autocomplete.Empty>No places match</Autocomplete.Empty>
 * 	<Autocomplete.List items={places}>
 * 		{(place) => <Autocomplete.Option key={place.id} value={place.id} label={place.name} description={place.country} />}
 * 	</Autocomplete.List>
 * </Autocomplete>
 */
export function Autocomplete(handle: Handle<Autocomplete.Props, Autocomplete.Context>) {
	return () => {
		let {
			id,
			label,
			children,
			valueName,
			variant = "field",
			mix,
			autoComplete = "off",
			...rest
		} = handle.props;
		let labelledBy = rest["aria-labelledby"];
		handle.context.set({ id, label, labelledBy });

		warnIfNoAccessibleLabel(
			{ "aria-label": label, "aria-labelledby": labelledBy },
			"Autocomplete: pass `label` or `aria-labelledby` so the field and its list have a name.",
		);

		return (
			<div
				data-slot="autocomplete"
				data-variant={variant}
				mix={mergeMix([raw({ position: "relative", inlineSize: "100%", minInlineSize: "0" })], mix)}
			>
				<Input
					{...rest}
					id={id}
					aria-label={label}
					autoComplete={autoComplete}
					list={`${id}-suggestions`}
					data-autocomplete-input=""
					mix={[
						raw({
							minInlineSize: "0",
							textOverflow: "ellipsis",
							fontSize: "var(--ui-autocomplete-font-size, var(--ui-text-sm, 0.875rem))",
							blockSize: "var(--ui-autocomplete-block-size, calc(var(--ui-spacing, 0.25rem) * 10))",
						}),
						when('[data-variant="bare"] > &', [
							raw({
								borderWidth: "0",
								backgroundColor: "transparent",
								padding: "0",
								outline: "none",
								boxShadow: "none",
							}),
						]),
					]}
				/>
				{valueName ? (
					<input type="hidden" name={valueName} value="" data-autocomplete-value="" />
				) : null}
				<div
					id={`${id}-popup`}
					popover="manual"
					data-autocomplete-popup=""
					mix={[
						floatingSurface(),
						surfaceInset(),
						raw({
							position: "fixed",
							inset: "auto",
							margin: "0",
							boxSizing: "border-box",
							overflowY: "auto",
							overscrollBehavior: "contain",
							color: "var(--ui-neutral-fg-emphasis)",
							display: "flex",
							flexDirection: "column",
						}),
						when("&:not(:popover-open)", raw({ display: "none !important" })),
					]}
				>
					{children}
				</div>
				<AutocompleteSync />
			</div>
		);
	};
}

/**
 * A line at the top of the list, shown while the field is empty, such as "Suggested destinations".
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the heading.
 */
Autocomplete.Heading = function AutocompleteHeading(handle: Handle<Autocomplete.PartProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="autocomplete-heading"
				{...rest}
				data-autocomplete-heading=""
				mix={mergeMix(
					[
						pi(3),
						raw({
							order: "-1",
							paddingBlock: "0.375rem",
							fontSize: "0.75rem",
							fontWeight: "600",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What the list says under its options when the typed text matches none; "No matches" when
 * given no words of its own. Hidden until nothing matches.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the message.
 */
Autocomplete.Empty = function AutocompleteEmpty(handle: Handle<Autocomplete.PartProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="autocomplete-empty"
				hidden
				{...rest}
				data-autocomplete-empty=""
				mix={mergeMix([pi(3), pb(2), text("sm"), fg("neutral.muted"), raw({ order: "1" })], mix)}
			>
				{children ?? DEFAULT_EMPTY_LABEL}
			</div>
		);
	};
};

/**
 * The field's ids and name, or ones of the list's own when it is drawn outside a field.
 *
 * @param handle The part's handle.
 * @returns What the nearest field shares.
 */
function readField<P>(handle: Handle<P>): Autocomplete.Context {
	return (
		(handle.context.get(Autocomplete) as Autocomplete.Context | undefined) ?? {
			id: handle.id,
			label: undefined,
			labelledBy: undefined,
		}
	);
}

/**
 * The suggestions: the field's native `<datalist>`, which works before the island loads, and
 * the styled listbox the island shows in its place, both drawn from what the render function
 * returns for each item.
 *
 * @param handle Runtime handle carrying the items and the render function.
 * @returns The render function producing the datalist and the listbox.
 * @template T The caller's own record for one suggestion.
 */
Autocomplete.List = function AutocompleteList<T>(handle: Handle<Autocomplete.ListProps<T>>) {
	return () => {
		let { children, items } = handle.props;
		let { id, label, labelledBy } = readField(handle);
		let nodes = items.map((item, index) => children(item, index));

		return (
			<>
				<datalist id={`${id}-suggestions`}>
					{nodes.map((node, index) => (
						<OptionScope key={itemKey(node, index)} id={undefined}>
							{node}
						</OptionScope>
					))}
				</datalist>
				<div
					id={`${id}-listbox`}
					role="listbox"
					aria-label={label}
					aria-labelledby={labelledBy}
					data-autocomplete-listbox=""
				>
					{nodes.map((node, index) => (
						<OptionScope key={itemKey(node, index)} id={`${id}-option-${index}`}>
							{node}
						</OptionScope>
					))}
				</div>
			</>
		);
	};
};

namespace OptionScope {
	export interface Props {
		/** The listbox row's id, or `undefined` while the option is drawn into the datalist. */
		id: string | undefined;
		children?: RemixNode;
	}

	/** Where an option is being drawn. */
	export interface Context {
		id: string | undefined;
	}
}

/** Tells the option drawn inside it whether it is a datalist entry or a listbox row. */
function OptionScope(handle: Handle<OptionScope.Props, OptionScope.Context>) {
	return () => {
		handle.context.set({ id: handle.props.id });
		return <>{handle.props.children}</>;
	};
}

/**
 * One suggestion. In the list it is a row with its glyph in a tinted square and the label over
 * its description, both truncating so a long place name never widens the list, at least the
 * pointer target size tall; in the native datalist it is the label alone.
 *
 * @param handle Runtime handle carrying the suggestion.
 * @returns The render function producing the row, or the datalist entry.
 */
Autocomplete.Option = function AutocompleteOption(handle: Handle<Autocomplete.OptionProps>) {
	return () => {
		let { children, description, label, value } = handle.props;
		let scope = handle.context.get(OptionScope) as OptionScope.Context | undefined;
		if (scope && scope.id === undefined) return <option value={label} />;
		let glyph = children !== undefined && children !== null && children !== false;

		return (
			<div
				id={scope?.id ?? `${handle.id}-option`}
				role="option"
				aria-selected="false"
				data-slot="autocomplete-option"
				data-autocomplete-option=""
				data-value={value}
				data-label={label}
				data-description={description}
				mix={[
					hstack({ align: "center", gap: 3 }),
					rounded("md"),
					pi(3),
					pb(1.5),
					cursor("default"),
					raw({
						minBlockSize: "max(2.75rem, var(--ui-target-size))",
						scrollMarginBlock: "0.25rem",
					}),
					hover(bg("neutral.bg-tint-hover")),
					when('&[aria-selected="true"]', [bg("brand.bg-tint-pressed")]),
					when("&[hidden]", raw({ display: "none" })),
					when(
						"& mark",
						raw({ backgroundColor: "transparent", color: "inherit", fontWeight: "700" }),
					),
				]}
			>
				{glyph ? (
					<span
						aria-hidden="true"
						mix={[
							rounded("md"),
							bg("neutral.bg-tint-hover"),
							fg("neutral"),
							raw({
								display: "grid",
								placeItems: "center",
								flexShrink: "0",
								inlineSize: "2rem",
								blockSize: "2rem",
								"& svg": { inlineSize: "1rem", blockSize: "1rem" },
							}),
						]}
					>
						{children}
					</span>
				) : null}
				<span mix={[raw({ display: "grid", minInlineSize: "0", flex: "1" })]}>
					<span data-autocomplete-label="" mix={[truncate(), text("sm"), fg("neutral.emphasis")]}>
						{label}
					</span>
					{description ? (
						<span
							data-autocomplete-description=""
							mix={[truncate(), text("xs"), fg("neutral.muted")]}
						>
							{description}
						</span>
					) : null}
				</span>
			</div>
		);
	};
};

/**
 * The island inside every {@link Autocomplete}: once hydrated it drops the field's datalist,
 * makes the field a combobox and opens the styled list on focus and typing. It renders only a
 * hidden marker, so the field and options stay server markup styled by the caller's mixins.
 *
 * @example <AutocompleteSync />
 */
export const AutocompleteSync: EntryComponent<Record<never, never>> = clientEntry(
	"@sdxc/ui/autocomplete#AutocompleteSync",
	function AutocompleteSync() {
		return () => <span hidden mix={[autocomplete()]} />;
	},
);
