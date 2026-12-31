/**
 * The toolbar above a list, as pieces a caller arranges: count tabs, search and facet filters
 * at the start, a quiet status and one View menu at the end, and applied filters as chips
 * below. Every control writes a URL search parameter through one GET form, so it works unscripted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import {
	CheckIcon,
	ChevronDownIcon,
	ListFilterIcon,
	SlidersHorizontalIcon,
	XIcon,
} from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, mergeMix, raw } from "@sdxc/u/general";
import {
	basis,
	block,
	container,
	flex,
	flexWrap,
	gap,
	grow,
	hidden,
	hstack,
	inlineFlex,
	items,
	justify,
	shrink,
	vstack,
} from "@sdxc/u/layout";
import { divide, overflowY } from "@sdxc/u/overflow";
import { at } from "@sdxc/u/responsive";
import { bs, is, maxBs, maxIs, minIs, mis, p, pb, pbe, pi, pis } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { nowrap, tabularNums, text, textDecoration, truncate, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { Checkbox } from "../components/checkbox.js";
import { Keyboard } from "../components/keyboard.js";
import { Popover } from "../components/popover.js";
import { SearchField } from "../components/search-field.js";
import { floatingSurface, surfaceInset } from "../styles/floating-surface.js";
import { interactiveTransition } from "../styles/interactive-transition.js";

import { closePopoverOnSubmit } from "./mixins/close-popover-on-submit.js";
import { escapeLink } from "./mixins/escape-link.js";
import {
	carriedParams,
	clearFiltersHref,
	paramValues,
	removeFilterHref,
	setParamHref,
} from "./utils/search-params.js";

/** The URL read when `url` is unset: a page with nothing applied. */
const DEFAULT_URL = "/";

/** Search parameter the search field writes when `name` is unset. */
const DEFAULT_SEARCH_PARAM = "q";

/** Search parameter the sort group writes when `name` is unset. */
const DEFAULT_SORT_PARAM = "sort";

/** Container name the bar declares, which its parts query to wrap or collapse. */
const CONTAINER = "filter-bar";

/** Container width from which a collapsing bar shows each facet inline rather than behind "Filters". */
const COLLAPSE_WIDTH = "32rem";

/** Container width from which the status shows; a narrower bar gives its space to the controls. */
const STATUS_WIDTH = "56rem";

/** Container width from which the View trigger shows its text beside the icon. */
const OPTIONS_LABEL_WIDTH = "28rem";

/** The marker attribute the toolbar's layout selects its parts by. */
const PART = "data-filter-bar-part";

/** Where a facet part is being drawn inside {@link FilterBar.Facets}. */
type FacetPlace = "list" | "popover" | "trigger";

/** Prop types for {@link FilterBar}, its parts, {@link FilterBarClear} and {@link FilterBarApply}. */
export namespace FilterBar {
	/** When the bar's tab, sort, chip and clear links prefetch their page, as `LinkButton` does. */
	export type Prefetch = "intent" | "viewport";

	/** Every native `<div>` attribute, plus where the bar reads and submits its filters. */
	export interface Props extends Omit<TagProps<"div">, "id"> {
		/** Prefix for the form and popover ids; unique on the page. */
		id: string;
		/** Prefetches the page behind each tab, sort, chip-remove and clear link; unset prefetches none. */
		prefetch?: Prefetch;
		/**
		 * The named `<Frame>` the bar's form and links load into, so applying a filter reloads only
		 * that frame while the address still moves; unset loads the whole page.
		 */
		target?: string;
		/**
		 * The page's current URL, where every applied value is read from.
		 *
		 * @default "/", a page with no parameters
		 */
		url?: URL | string;
		/** Where the form submits. Defaults to the current path. */
		action?: string;
		/** Locale for the counts. Defaults to the runtime's. */
		locale?: string;
	}

	/** An applied facet, as its part recorded it for the chips. */
	export interface AppliedFacet {
		name: string;
		label: string;
		icon?: RemixNode;
		values: string[];
		/** Each option's label by value, filled as the facet's options render. */
		options: Map<string, RemixNode>;
		popoverId: string;
	}

	/**
	 * What the parts record while they render, so the chips, Clear and the hidden form after
	 * them know which parameters the bar owns and which values are applied.
	 */
	export interface Registry {
		names: string[];
		facets: AppliedFacet[];
		search?: { name: string; label: string; query: string };
	}

	/** What the bar shares with its parts. */
	export interface Context {
		id: string;
		formId: string;
		url: URL | string;
		prefetch?: Prefetch;
		target?: string;
		numbers: Intl.NumberFormat;
		registry: Registry;
	}

	/** Every native `<a>` attribute, plus the slice's size and whether it is the one shown. */
	export type TabProps = TagProps<"a"> & {
		/** Records in the slice; omitted hides the count, and 0 draws it muted. */
		count?: number;
		/** Marks the slice the page shows with `aria-current="page"`. */
		current?: boolean;
	};

	/** The search field's input attributes; its `aria-label` also names its chip. */
	export interface SearchProps {
		/** The input's id, for `rowNavigation({ search })` or a label. @default `${id}-search` */
		id?: string;
		/** Search parameter it writes. @default "q" */
		name?: string;
		/** Accessible name; the field shows no visible label, and its chip names the filter so. */
		"aria-label": string;
		placeholder?: string;
	}

	/** Every native `<div>` attribute, plus whether the facets fold behind one trigger. */
	export interface FacetsProps extends TagProps<"div"> {
		/** Moves the facets behind one "Filters (n)" popover while the bar is narrower than 32rem. */
		collapse?: boolean;
	}

	/** What {@link FilterBar.Facets} shares with its facets. */
	export interface FacetsContext {
		listId: string;
		collapse: boolean;
	}

	/**
	 * A filterable field, written to the URL as one repeated parameter
	 * (`?status=up&status=down`). Its name and glyph repeat on its trigger, its picker and its
	 * chip, and its name reads in the chip's accessible names, so both stay props.
	 */
	export interface FacetProps {
		/** The search parameter this facet owns. */
		name: string;
		label: string;
		/** A glyph drawn before the label on the trigger and chip, decorative. */
		icon?: RemixNode;
		/** The facet's {@link FilterBar.Option}s, then its {@link FilterBar.Apply}. */
		children?: RemixNode;
	}

	/** What a facet shares with its options. */
	export interface FacetContext {
		name: string;
		selected: string[];
		/** Where the options record their labels for the chip; unset outside a bar. */
		entry?: AppliedFacet;
	}

	/** One value a facet filters by, labelled by its children. */
	export interface OptionProps {
		/** What the facet's parameter holds when this value is applied. */
		value: string;
		/** Records holding this value in the current results; omitted shows no count. */
		count?: number;
		/** A glyph or status dot drawn before the label, decorative. */
		icon?: RemixNode;
		children?: RemixNode;
	}

	/** The facet picker's submit button; its text is a plain string. */
	export interface ApplyPartProps {
		children: string;
	}

	/** Every native `<div>` attribute, plus the sort parameter and its default. */
	export interface SortProps extends TagProps<"div"> {
		/** Search parameter it writes. @default "sort" */
		name?: string;
		/** The order the list uses while the URL names none. */
		defaultValue: string;
	}

	/** What a sort group shares with its parts. */
	export interface SortContext {
		name: string;
		current: string;
		defaultValue: string;
		labelId: string;
	}

	/** Every native `<a>` attribute, plus the order it picks. */
	export type SortOptionProps = Omit<TagProps<"a">, "href" | "role"> & {
		value: string;
	};

	/** Every native `<div>` attribute, plus the chips' operator and remove words. */
	export interface ChipsProps extends TagProps<"div"> {
		/** A chip's operator for one value, such as "is". */
		isLabel: string;
		/** A chip's operator for several values, such as "is any of". */
		isAnyOfLabel: string;
		/** Read before a chip's field and values on its remove link, such as "Remove". */
		removeLabel: string;
	}

	/** The link that removes every filter; its text is a plain string. */
	export interface ClearPartProps {
		/** The key cap beside it. @default "Esc" */
		keyLabel?: string;
		children: string;
	}

	/** Props {@link FilterBarApply} serializes for hydration, which is why they are a `type`. */
	export type ApplyProps = {
		/** The bar's form, which the button submits. */
		formId: string;
		label: string;
	};

	/** Props {@link FilterBarClear} serializes for hydration, which is why they are a `type`. */
	export type ClearProps = {
		href: string;
		label: string;
		prefetch?: Prefetch;
		/** The frame the link loads into. */
		target?: string;
		/** The key cap printed after the label. */
		keyHint: string;
	};
}

/**
 * The bar's context as a part read it, or the defaults a part uses alone: a page with nothing
 * applied.
 *
 * @param context What `handle.context.get(FilterBar)` returned.
 * @returns The bar's context.
 */
function barContext(context: unknown): FilterBar.Context {
	return (
		(context as FilterBar.Context | undefined) ?? {
			id: "filter-bar",
			formId: "filter-bar-form",
			url: DEFAULT_URL,
			numbers: new Intl.NumberFormat(),
			registry: { names: [], facets: [] },
		}
	);
}

/**
 * Renders the bar as a size container stacking its {@link FilterBar.Toolbar} and
 * {@link FilterBar.Chips}, then the hidden GET form every control submits through. Facet
 * checkboxes, the search field and the carried parameters all belong to that form, so Apply or
 * Enter submits the whole view; tabs, sort orders and chip removal are plain links.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the bar's markup.
 * @example
 * <FilterBar id="monitors" url={request.url} prefetch="intent">
 * 	<FilterBar.Toolbar aria-label="Filter monitors">
 * 		<FilterBar.Tabs aria-label="Monitor states">
 * 			<FilterBar.Tab href="?state=active" count={26} current>Active</FilterBar.Tab>
 * 		</FilterBar.Tabs>
 * 		<FilterBar.Search aria-label="Search monitors" placeholder="Search…" />
 * 		<FilterBar.Facets>
 * 			<FilterBar.Facet name="status" label="Status">
 * 				<FilterBar.Option value="down" count={2}>Down</FilterBar.Option>
 * 				<FilterBar.Apply>Apply</FilterBar.Apply>
 * 			</FilterBar.Facet>
 * 		</FilterBar.Facets>
 * 		<FilterBar.ViewTrigger>View</FilterBar.ViewTrigger>
 * 		<FilterBar.ViewMenu aria-label="View">
 * 			<FilterBar.Sort defaultValue="name">
 * 				<FilterBar.SortLabel>Sort by</FilterBar.SortLabel>
 * 				<FilterBar.SortOption value="name">Name</FilterBar.SortOption>
 * 			</FilterBar.Sort>
 * 		</FilterBar.ViewMenu>
 * 	</FilterBar.Toolbar>
 * 	<FilterBar.Chips isLabel="is" isAnyOfLabel="is any of" removeLabel="Remove">
 * 		<FilterBar.Clear>Clear filters</FilterBar.Clear>
 * 	</FilterBar.Chips>
 * </FilterBar>
 */
export function FilterBar(handle: Handle<FilterBar.Props, FilterBar.Context>) {
	return () => {
		let {
			id,
			url = DEFAULT_URL,
			prefetch,
			target,
			action,
			locale,
			children,
			mix,
			...rest
		} = handle.props;
		let formId = `${id}-form`;
		handle.context.set({
			id,
			formId,
			url,
			prefetch,
			target,
			numbers: new Intl.NumberFormat(locale),
			registry: { names: [], facets: [] },
		});

		return (
			<div
				{...rest}
				data-slot="filter-bar"
				mix={mergeMix(
					[container(CONTAINER), is("100%"), vstack({ gap: 2 }), minIs(0), text("sm")],
					mix,
				)}
			>
				{children}
				<FilterForm action={action} />
			</div>
		);
	};
}

/**
 * The hidden GET form, carrying every parameter the bar's parts do not own. It renders after
 * the parts, so the names they recorded are known.
 *
 * @param handle Runtime handle carrying the form's action.
 * @returns The render function producing the form.
 */
function FilterForm(handle: Handle<{ action?: string }>) {
	return () => {
		let context = barContext(handle.context.get(FilterBar));
		return (
			<form
				id={context.formId}
				method="get"
				action={handle.props.action}
				data-rmx-target={context.target}
				hidden
			>
				{carriedParams(context.url, context.registry.names).map(([name, value]) => (
					<input type="hidden" name={name} value={value} />
				))}
				<button type="submit" tabIndex={-1} aria-hidden="true" />
			</form>
		);
	};
}

/**
 * The toolbar row: its parts wrap as the bar narrows, and the {@link FilterBar.Status} and
 * {@link FilterBar.ViewTrigger} sit together at the row's end. Name it with `aria-label`.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 * @example <FilterBar.Toolbar aria-label="Filter monitors">…</FilterBar.Toolbar>
 */
FilterBar.Toolbar = function FilterBarToolbar(handle: Handle<TagProps<"div">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				role="toolbar"
				data-slot="filter-bar-row"
				{...rest}
				mix={mergeMix(
					[
						flex(),
						flexWrap(),
						items("center"),
						raw({ gap: "0.5rem 0.75rem" }),
						minIs(0),
						when(
							`& > [${PART}=status], & > [${PART}=view-trigger]`,
							raw({ marginInlineStart: "auto" }),
						),
						raw({
							[`@container ${CONTAINER} (min-width: ${STATUS_WIDTH})`]: {
								[`& > [${PART}=status] ~ [${PART}=view-trigger]`]: { marginInlineStart: "0" },
							},
						}),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
};

/**
 * The count tabs, saved slices of the list linked rather than filtered, wrapping each whole when
 * they outgrow the bar. Name them with `aria-label`.
 *
 * @param handle Runtime handle carrying the navigation's props.
 * @returns The render function producing the navigation.
 * @example <FilterBar.Tabs aria-label="Monitor states">{tabs}</FilterBar.Tabs>
 */
FilterBar.Tabs = function FilterBarTabs(handle: Handle<TagProps<"nav">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<nav
				data-slot="filter-bar-tabs"
				{...rest}
				mix={mergeMix([hstack({ gap: 1 }), flexWrap(), minIs(0), maxIs("100%")], mix)}
			>
				{children}
			</nav>
		);
	};
};

/**
 * One count tab: a link to its slice, the current one marked for assistive technology and drawn
 * in the emphasis ink, its count tabular so the row holds still as numbers change. An empty
 * slice keeps its tab with a muted, unfilled count.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the tab.
 * @example <FilterBar.Tab href="?state=paused" count={41}>Paused</FilterBar.Tab>
 */
FilterBar.Tab = function FilterBarTab(handle: Handle<FilterBar.TabProps>) {
	return () => {
		let { count, current, children, mix, ...rest } = handle.props;
		let context = barContext(handle.context.get(FilterBar));
		return (
			<a
				data-rmx-prefetch={context.prefetch}
				data-rmx-target={context.target}
				aria-current={current ? "page" : undefined}
				data-slot="filter-bar-tab"
				{...rest}
				mix={mergeMix(
					[
						interactiveTransition(),
						inlineFlex(),
						items("center"),
						gap(1.5),
						bs(8),
						pi(2),
						rounded("md"),
						fg("neutral.muted"),
						textDecoration("none"),
						nowrap(),
						hover([fg("neutral.emphasis"), bg("neutral.bg-tint-hover")]),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
						when('&[aria-current="page"]', [fg("neutral.emphasis"), weight(600)]),
					],
					mix,
				)}
			>
				{children}
				{count === undefined ? null : (
					<span
						data-slot="count"
						data-empty={count === 0 ? "" : undefined}
						mix={[
							pi(1.5),
							rounded("full"),
							bg("neutral.tint"),
							fg("neutral"),
							text("xs"),
							weight(500),
							tabularNums(),
							when("&[data-empty]", [bg("transparent"), fg("neutral.muted"), weight(400)]),
						]}
					>
						{context.numbers.format(count)}
					</span>
				)}
			</a>
		);
	};
};

/**
 * The search field, between 14rem and 20rem wide, or all a narrow bar's row has left beside what
 * fits next to it, part of the bar's form; a query in the URL
 * fills it and shows as a chip. Its input's id is `id`, or `<bar id>-search`, so a list's `/`
 * key can focus it (`<Table.Keys search="monitors-search" />`).
 *
 * @param handle Runtime handle carrying the field's props.
 * @returns The render function producing the field.
 * @example <FilterBar.Search aria-label="Search monitors" placeholder="Search…" />
 */
FilterBar.Search = function FilterBarSearch(handle: Handle<FilterBar.SearchProps>) {
	return () => {
		let { id, name = DEFAULT_SEARCH_PARAM, placeholder } = handle.props;
		let label = handle.props["aria-label"];
		let context = barContext(handle.context.get(FilterBar));
		let query = paramValues(context.url, name)[0] ?? "";
		context.registry.names.push(name);
		context.registry.search = { name, label, query };
		return (
			<SearchField
				aria-label={label}
				data-filter-bar-part="search"
				mix={[
					grow(),
					basis("14rem"),
					minIs("10rem"),
					maxIs("20rem"),
					raw({
						[`@container ${CONTAINER} (max-width: calc(${COLLAPSE_WIDTH} - 1px))`]: {
							flexBasis: "10rem",
							maxInlineSize: "none",
						},
					}),
				]}
			>
				<SearchField.Input
					id={id ?? `${context.id}-search`}
					name={name}
					form={context.formId}
					defaultValue={query}
					placeholder={placeholder}
					autocomplete="off"
					mix={[bs(8)]}
				/>
			</SearchField>
		);
	};
};

namespace FacetScope {
	export interface Props {
		place: FacetPlace;
		children?: RemixNode;
	}
	export interface Context {
		place: FacetPlace;
	}
}

/**
 * Draws the facets' children for one place: each facet's trigger in the list, its picker
 * outside it, and the "Filters" trigger before both.
 */
function FacetScope(handle: Handle<FacetScope.Props, FacetScope.Context>) {
	return () => {
		handle.context.set({ place: handle.props.place });
		return <>{handle.props.children}</>;
	};
}

/**
 * The facet triggers, wrapping in a row; with `collapse`, a narrow bar folds them into one
 * popover behind the {@link FilterBar.FacetsTrigger} written among them. Each facet's picker
 * renders outside the list, so a chip reopens it even while the list is folded.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the facets.
 * @example <FilterBar.Facets collapse><FilterBar.FacetsTrigger>Filters</FilterBar.FacetsTrigger>{facets}</FilterBar.Facets>
 */
FilterBar.Facets = function FilterBarFacets(
	handle: Handle<FilterBar.FacetsProps, FilterBar.FacetsContext>,
) {
	return () => {
		let { collapse = false, children, mix, ...rest } = handle.props;
		let context = barContext(handle.context.get(FilterBar));
		let listId = `${context.id}-facets`;
		handle.context.set({ listId, collapse });
		return (
			<div
				data-slot="filter-bar-facets"
				data-filter-bar-part="facets"
				{...rest}
				mix={mergeMix([flex(), flexWrap(), items("center"), gap(1), minIs(0)], mix)}
			>
				<div
					id={listId}
					popover={collapse ? "auto" : undefined}
					data-slot="filter-bar-facet-list"
					mix={[collapse ? collapsibleFacets() : [flex(), flexWrap(), items("center"), gap(1)]]}
				>
					<FacetScope place="list">{children}</FacetScope>
				</div>
				<FacetScope place="popover">{children}</FacetScope>
				<FacetScope place="trigger">{children}</FacetScope>
			</div>
		);
	};
};

/**
 * The "Filters (n)" button a collapsing {@link FilterBar.Facets} shows while the bar is narrower
 * than 32rem, counting the facets applied; it draws nothing in a bar that does not collapse.
 *
 * @param handle Runtime handle carrying the button's text.
 * @returns The render function producing the button.
 * @example <FilterBar.FacetsTrigger>Filters</FilterBar.FacetsTrigger>
 */
FilterBar.FacetsTrigger = function FilterBarFacetsTrigger(
	handle: Handle<{ children?: RemixNode }>,
) {
	return () => {
		let scope = handle.context.get(FacetScope) as FacetScope.Context | undefined;
		let facets = handle.context.get(FilterBar.Facets) as FilterBar.FacetsContext | undefined;
		if (scope?.place !== "trigger" || !facets?.collapse) return null;
		let context = barContext(handle.context.get(FilterBar));
		return (
			<FacetTrigger
				popoverId={facets.listId}
				label={handle.props.children}
				icon={<ListFilterIcon size={16} />}
				applied={context.registry.facets.filter((facet) => facet.values.length > 0).length}
				collapsed
			/>
		);
	};
};

/**
 * One facet: its trigger among the facets, with no chrome until hovered, dashed while nothing is
 * applied and solid with the applied count once something is, and its picker, a native popover
 * of its {@link FilterBar.Option} checkboxes and {@link FilterBar.Apply}. Tab moves from the
 * trigger into the list, Space toggles a value, and Escape closes it unchanged.
 *
 * @param handle Runtime handle carrying the facet.
 * @returns The render function producing the facet for the place it is drawn in.
 * @example
 * <FilterBar.Facet name="status" label="Status">
 * 	<FilterBar.Option value="down" count={2}>Down</FilterBar.Option>
 * 	<FilterBar.Apply>Apply</FilterBar.Apply>
 * </FilterBar.Facet>
 */
FilterBar.Facet = function FilterBarFacet(
	handle: Handle<FilterBar.FacetProps, FilterBar.FacetContext>,
) {
	return () => {
		let { name, label, icon, children } = handle.props;
		let context = barContext(handle.context.get(FilterBar));
		let scope = handle.context.get(FacetScope) as FacetScope.Context | undefined;
		let place = scope?.place ?? "list";
		let popoverId = `${context.id}-facet-${name}`;
		let selected = paramValues(context.url, name);

		if (place === "list") {
			context.registry.names.push(name);
			context.registry.facets.push({
				name,
				label,
				icon,
				values: selected,
				options: new Map(),
				popoverId,
			});
			return (
				<FacetTrigger popoverId={popoverId} label={label} icon={icon} applied={selected.length} />
			);
		}
		if (place === "trigger") return null;

		let entry = context.registry.facets.find((facet) => facet.name === name);
		handle.context.set({ name, selected, entry });
		let legendId = `${popoverId}-legend`;
		return (
			<Popover
				id={popoverId}
				placement="bottom-start"
				role="dialog"
				aria-labelledby={legendId}
				data-slot="filter-bar-facet-popover"
				mix={[surfaceInset(), minIs("14rem"), maxIs("min(20rem, calc(100vw - 2rem))")]}
			>
				<div
					role="group"
					aria-labelledby={legendId}
					mix={[vstack({ gap: 0.5 }), minIs(0), maxBs("18rem"), overflowY("auto")]}
				>
					<span id={legendId} mix={[pi(2), pb(1), text("xs"), weight(600), fg("neutral.muted")]}>
						{label}
					</span>
					{children}
				</div>
			</Popover>
		);
	};
};

/**
 * One value of a facet: a checkbox in the bar's form with its glyph, label and count. Its label
 * also names the value on the facet's chip.
 *
 * @param handle Runtime handle carrying the value.
 * @returns The render function producing the option.
 * @example <FilterBar.Option value="down" count={2} icon={<StatusDot />}>Down</FilterBar.Option>
 */
FilterBar.Option = function FilterBarOption(handle: Handle<FilterBar.OptionProps>) {
	return () => {
		let { value, count, icon, children } = handle.props;
		let context = barContext(handle.context.get(FilterBar));
		let facet = handle.context.get(FilterBar.Facet) as FilterBar.FacetContext | undefined;
		facet?.entry?.options.set(value, children);
		return (
			<div
				data-slot="filter-bar-option"
				mix={[
					pi(2),
					pb(1.5),
					rounded("md"),
					hover(bg("neutral.bg-tint-hover")),
					when("& label", [is("full"), cursor("pointer")]),
				]}
			>
				<Checkbox
					name={facet?.name}
					value={value}
					form={context.formId}
					defaultChecked={facet?.selected.includes(value) ?? false}
					color="brand"
				>
					{icon}
					<span mix={[grow(), truncate()]}>{children}</span>
					{count === undefined ? null : (
						<span data-slot="count" mix={[mis("auto"), pis(3), fg("neutral.muted"), tabularNums()]}>
							{context.numbers.format(count)}
						</span>
					)}
				</Checkbox>
			</div>
		);
	};
};

/**
 * The facet picker's Apply button, pinned under its options: it submits the bar's form and,
 * once hydrated, closes the picker.
 *
 * @param handle Runtime handle carrying the button's text.
 * @returns The render function producing the button's row.
 * @example <FilterBar.Apply>Apply</FilterBar.Apply>
 */
FilterBar.Apply = function FilterBarApplyPart(handle: Handle<FilterBar.ApplyPartProps>) {
	return () => {
		let context = barContext(handle.context.get(FilterBar));
		return (
			<div
				data-slot="filter-bar-apply"
				mix={[
					flex(),
					justify("end"),
					pi(1),
					raw({
						position: "sticky",
						insetBlockEnd: "0",
						paddingBlockStart: "0.5rem",
						backgroundColor: "inherit",
					}),
				]}
			>
				<FilterBarApply formId={context.formId} label={handle.props.children} />
			</div>
		);
	};
};

/**
 * Quiet text at the row's end, such as an `AutoRefresh` status: small, muted, and hidden while
 * the bar is narrower than 56rem.
 *
 * @param handle Runtime handle carrying the status's props.
 * @returns The render function producing the status.
 * @example <FilterBar.Status><AutoRefresh …><AutoRefresh.Status /></AutoRefresh></FilterBar.Status>
 */
FilterBar.Status = function FilterBarStatus(handle: Handle<TagProps<"div">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="filter-bar-status"
				data-filter-bar-part="status"
				{...rest}
				mix={mergeMix(
					[
						hidden(),
						at(STATUS_WIDTH, CONTAINER, block()),
						minIs(0),
						text("xs"),
						fg("neutral.muted"),
						truncate(),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
};

/**
 * The View button at the row's end, opening the {@link FilterBar.ViewMenu}: a sliders glyph,
 * and its text from 28rem of bar width, kept for assistive technology below that.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <FilterBar.ViewTrigger>View</FilterBar.ViewTrigger>
 */
FilterBar.ViewTrigger = function FilterBarViewTrigger(handle: Handle<TagProps<"button">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = barContext(handle.context.get(FilterBar));
		return (
			<Button
				variant="ghost"
				size="sm"
				commandfor={`${context.id}-options`}
				command="toggle-popover"
				data-slot="filter-bar-options"
				data-filter-bar-part="view-trigger"
				{...rest}
				mix={mergeMix(
					[shrink(0), fg("neutral"), weight(400), when("& > svg", fg("neutral.muted"))],
					mix,
				)}
			>
				<SlidersHorizontalIcon size={16} aria-hidden="true" />
				<span
					data-slot="label"
					mix={[
						/** Hidden but read below 28rem, shown from there, in one rule so the width always wins. */
						raw({
							position: "absolute",
							inlineSize: "1px",
							blockSize: "1px",
							margin: "-1px",
							overflow: "hidden",
							clip: "rect(0, 0, 0, 0)",
							whiteSpace: "nowrap",
							[`@container ${CONTAINER} (min-width: ${OPTIONS_LABEL_WIDTH})`]: {
								position: "static",
								inlineSize: "auto",
								blockSize: "auto",
								margin: "0",
								overflow: "visible",
								clip: "auto",
							},
						}),
					]}
				>
					{children}
				</span>
			</Button>
		);
	};
};

/**
 * The View popover: every control that changes how the list is shown, rather than what it
 * holds, each child its own group under a divider (a {@link FilterBar.Sort}, an inline
 * `ViewOptions`, an `AutoRefresh` choices row). Name it with `aria-label`.
 *
 * @param handle Runtime handle carrying the popover's props.
 * @returns The render function producing the popover.
 * @example <FilterBar.ViewMenu aria-label="View">{groups}</FilterBar.ViewMenu>
 */
FilterBar.ViewMenu = function FilterBarViewMenu(handle: Handle<Omit<Popover.Props, "id">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = barContext(handle.context.get(FilterBar));
		return (
			<Popover
				placement="bottom-end"
				role="dialog"
				data-slot="filter-bar-options-menu"
				{...rest}
				id={`${context.id}-options`}
				mix={mergeMix(
					[
						p(3),
						is("20rem"),
						maxIs("calc(100vw - 2rem)"),
						vstack({ gap: 3 }),
						divide("block", "neutral.border"),
						when("& > *:not(:last-child)", pbe(3)),
					],
					mix,
				)}
			>
				{children}
			</Popover>
		);
	};
};

/**
 * The sort orders as one group of links, named by its {@link FilterBar.SortLabel}, so choosing
 * an order keeps every filter and works as a plain navigation; the default order drops the
 * parameter.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the group.
 * @example <FilterBar.Sort defaultValue="name"><FilterBar.SortLabel>Sort by</FilterBar.SortLabel>{options}</FilterBar.Sort>
 */
FilterBar.Sort = function FilterBarSort(
	handle: Handle<FilterBar.SortProps, FilterBar.SortContext>,
) {
	return () => {
		let { name = DEFAULT_SORT_PARAM, defaultValue, children, mix, ...rest } = handle.props;
		let context = barContext(handle.context.get(FilterBar));
		let labelId = `${context.id}-sort-label`;
		handle.context.set({
			name,
			defaultValue,
			current: paramValues(context.url, name)[0] ?? defaultValue,
			labelId,
		});
		return (
			<div
				id={`${context.id}-sort`}
				role="group"
				aria-labelledby={rest["aria-label"] === undefined ? labelId : undefined}
				data-slot="filter-bar-sort"
				{...rest}
				mix={mergeMix([vstack({ gap: 0.5, align: "stretch" }), minIs(0)], mix)}
			>
				{children}
			</div>
		);
	};
};

/**
 * A sort group's heading, such as "Sort by", which names it.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the heading.
 * @example <FilterBar.SortLabel>Sort by</FilterBar.SortLabel>
 */
FilterBar.SortLabel = function FilterBarSortLabel(handle: Handle<TagProps<"span">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let sort = handle.context.get(FilterBar.Sort) as FilterBar.SortContext | undefined;
		return (
			<span
				id={sort?.labelId}
				data-slot="filter-bar-sort-label"
				{...rest}
				mix={mergeMix([pi(2), pb(1), text("xs"), weight(600), fg("neutral.muted")], mix)}
			>
				{children}
			</span>
		);
	};
};

/**
 * One sort order as a link to the URL that picks it, the current one checked.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 * @example <FilterBar.SortOption value="-checked">Last checked</FilterBar.SortOption>
 */
FilterBar.SortOption = function FilterBarSortOption(handle: Handle<FilterBar.SortOptionProps>) {
	return () => {
		let { value, children, mix, ...rest } = handle.props;
		let context = barContext(handle.context.get(FilterBar));
		let sort = (handle.context.get(FilterBar.Sort) as FilterBar.SortContext | undefined) ?? {
			name: DEFAULT_SORT_PARAM,
			defaultValue: "",
			current: "",
			labelId: "",
		};
		let current = value === sort.current;
		return (
			<a
				href={setParamHref(context.url, sort.name, value === sort.defaultValue ? null : value)}
				data-rmx-prefetch={context.prefetch}
				data-rmx-target={context.target}
				aria-current={current ? "true" : undefined}
				data-slot="filter-bar-sort-option"
				{...rest}
				mix={mergeMix(
					[
						interactiveTransition(),
						flex(),
						items("center"),
						justify("between"),
						gap(2),
						bs(8),
						pi(2),
						rounded("md"),
						fg("neutral"),
						textDecoration("none"),
						hover([fg("neutral.emphasis"), bg("neutral.bg-tint-hover")]),
						focusVisible(outline({ color: "brand.ring", offset: -2 })),
						when('&[aria-current="true"]', [fg("neutral.emphasis"), weight(600)]),
						when("& > svg", [fg("brand"), shrink(0)]),
					],
					mix,
				)}
			>
				<span mix={[truncate()]}>{children}</span>
				{current ? <CheckIcon size={16} aria-hidden="true" /> : null}
			</a>
		);
	};
};

/**
 * The applied filters as chips under the toolbar, one per facet with values and one for the
 * search query, then its children, such as {@link FilterBar.Clear}. Write it after the toolbar:
 * it reads what the facets and search recorded; with nothing applied it renders nothing.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the chips.
 * @example <FilterBar.Chips isLabel="is" isAnyOfLabel="is any of" removeLabel="Remove"><FilterBar.Clear>Clear filters</FilterBar.Clear></FilterBar.Chips>
 */
FilterBar.Chips = function FilterBarChips(handle: Handle<FilterBar.ChipsProps>) {
	return () => {
		let { isLabel, isAnyOfLabel, removeLabel, children, mix, ...rest } = handle.props;
		let context = barContext(handle.context.get(FilterBar));
		let applied = context.registry.facets.filter((facet) => facet.values.length > 0);
		let search = context.registry.search?.query ? context.registry.search : undefined;
		if (applied.length === 0 && !search) return null;
		let words = { isLabel, isAnyOfLabel, removeLabel };
		return (
			<div
				data-slot="filter-bar-chips"
				{...rest}
				mix={mergeMix([flex(), flexWrap(), items("center"), gap(2), minIs(0)], mix)}
			>
				{applied.map((facet) => (
					<FilterChip
						name={facet.name}
						label={facet.label}
						icon={facet.icon}
						values={facet.values.map((value) => facet.options.get(value) ?? value)}
						popoverId={facet.popoverId}
						words={words}
					/>
				))}
				{search ? (
					<FilterChip
						name={search.name}
						label={search.label}
						values={[search.query]}
						words={words}
					/>
				) : null}
				{children}
			</div>
		);
	};
};

/**
 * "Clear filters" with its key cap, as the {@link FilterBarClear} island: a link to the URL
 * without any parameter the bar's parts own.
 *
 * @param handle Runtime handle carrying the link's text.
 * @returns The render function producing the link.
 * @example <FilterBar.Clear>Clear filters</FilterBar.Clear>
 */
FilterBar.Clear = function FilterBarClearPart(handle: Handle<FilterBar.ClearPartProps>) {
	return () => {
		let context = barContext(handle.context.get(FilterBar));
		return (
			<FilterBarClear
				href={clearFiltersHref(context.url, context.registry.names)}
				prefetch={context.prefetch}
				target={context.target}
				label={handle.props.children}
				keyHint={handle.props.keyLabel ?? "Esc"}
			/>
		);
	};
};

/**
 * Styles a collapsing facet list: inline in a wide bar, where its closed `popover` attribute
 * is overridden into the flow, and a floating panel anchored to "Filters" in a narrow one.
 *
 * @returns The mixins for the facet list host.
 */
function collapsibleFacets() {
	return [
		floatingSurface(),
		surfaceInset(),
		raw({
			inset: "auto",
			margin: 0,
			marginBlockStart: "0.25rem",
			positionArea: "bottom span-right",
			flexDirection: "column",
			alignItems: "stretch",
			gap: "0.25rem",
			minInlineSize: "12rem",
			"&:popover-open": { display: "flex" },
			[`@container ${CONTAINER} (min-width: ${COLLAPSE_WIDTH})`]: {
				position: "static",
				display: "flex",
				flexDirection: "row",
				flexWrap: "wrap",
				alignItems: "center",
				minInlineSize: 0,
				margin: 0,
				padding: 0,
				border: 0,
				boxShadow: "none",
				background: "transparent",
				color: "inherit",
				overflow: "visible",
			},
		}),
	];
}

/** Props for {@link FacetTrigger}. */
interface FacetTriggerProps {
	popoverId: string;
	label: RemixNode;
	icon?: RemixNode;
	/** Values applied through this trigger; 0 draws the dashed empty state. */
	applied: number;
	/** Marks the "Filters" trigger that only shows while the facets are collapsed. */
	collapsed?: boolean;
}

/**
 * Renders a facet's trigger: no chrome until hovered, a dashed outline then while nothing is
 * applied, and a solid outline with the applied count once something is.
 *
 * @param handle Runtime handle carrying the trigger's props.
 * @returns The render function producing the button.
 */
function FacetTrigger(handle: Handle<FacetTriggerProps>) {
	return () => {
		let { popoverId, label, icon, applied, collapsed } = handle.props;
		return (
			<button
				type="button"
				commandfor={popoverId}
				command="toggle-popover"
				data-slot={collapsed ? "filter-bar-collapse" : "filter-bar-facet"}
				data-applied={applied > 0 ? "" : undefined}
				mix={[
					interactiveTransition(),
					inlineFlex(),
					items("center"),
					gap(1.5),
					bs(8),
					pi(2.5),
					rounded("md"),
					border({ width: 1, style: "dashed", color: "transparent" }),
					bg("transparent"),
					fg("neutral"),
					text("sm"),
					nowrap(),
					cursor("pointer"),
					when("& > svg", [fg("neutral.muted"), shrink(0)]),
					raw({
						"& > svg:not([data-slot='filter-bar-chevron'])": {
							inlineSize: "1rem",
							blockSize: "1rem",
						},
						"@media (prefers-reduced-motion: no-preference)": {
							"& > [data-slot='filter-bar-chevron']": { transition: "rotate 150ms ease" },
						},
					}),
					when(
						`[data-slot='filter-bar']:has([id='${popoverId}']:popover-open) & > [data-slot='filter-bar-chevron']`,
						raw({ rotate: "180deg" }),
					),
					hover([bg("neutral.bg-tint-hover"), border("neutral.border"), fg("neutral.emphasis")]),
					when("&[data-applied]", [
						border({ width: 1, style: "solid", color: "neutral.border" }),
						fg("neutral.emphasis"),
					]),
					focusVisible(outline({ color: "brand.ring", offset: 2 })),
					collapsed ? at(COLLAPSE_WIDTH, CONTAINER, hidden()) : [],
				]}
			>
				{icon}
				{label}
				{applied > 0 ? (
					<span
						data-slot="count"
						mix={[
							pi(1.5),
							rounded("full"),
							bg("brand.tint"),
							fg("brand"),
							text("xs"),
							weight(600),
							tabularNums(),
						]}
					>
						{applied}
					</span>
				) : null}
				<ChevronDownIcon size={14} data-slot="filter-bar-chevron" />
			</button>
		);
	};
}

/** The words a chip reads, from {@link FilterBar.Chips}. */
interface ChipWords {
	isLabel: string;
	isAnyOfLabel: string;
	removeLabel: string;
}

/** Props for {@link FilterChip}. */
interface FilterChipProps {
	name: string;
	label: string;
	icon?: RemixNode;
	/** Each applied value's label, as its option drew it. */
	values: RemixNode[];
	/** The facet's picker, which the value segment reopens; unset draws the values as text. */
	popoverId?: string;
	words: ChipWords;
}

/**
 * Renders an applied filter as a segmented chip, field · operator · values · remove, where the
 * values reopen the facet's picker and remove is a link to the URL without that parameter. The
 * chip and its remove link are named from the chip's own segments.
 *
 * @param handle Runtime handle carrying the filter and its applied values.
 * @returns The render function producing the chip.
 */
function FilterChip(handle: Handle<FilterChipProps>) {
	return () => {
		let { name, label, icon, values, popoverId, words } = handle.props;
		let context = barContext(handle.context.get(FilterBar));
		let base = `${context.id}-chip-${name}`;
		let operator = values.length > 1 ? words.isAnyOfLabel : words.isLabel;
		let segment = [inlineFlex(), items("center"), gap(1.5), pi(2), bs("100%"), nowrap()];
		let summary = (
			<span id={`${base}-values`} mix={[truncate(), maxIs("16rem")]}>
				{values.map((value, index) => (
					<>
						{index > 0 ? ", " : null}
						{value}
					</>
				))}
			</span>
		);
		return (
			<span
				role="group"
				aria-labelledby={`${base}-field ${base}-operator ${base}-values`}
				data-slot="filter-bar-chip"
				data-name={name}
				mix={[
					inlineFlex(),
					items("stretch"),
					bs(7),
					maxIs("100%"),
					minIs(0),
					rounded("md"),
					border({ width: 1, color: "neutral.border" }),
					bg("neutral.tint"),
					divide("inline", "neutral.border"),
					raw({ overflow: "hidden" }),
				]}
			>
				<span
					data-slot="field"
					mix={[
						...segment,
						fg("neutral.emphasis"),
						weight(500),
						when("& > svg", fg("neutral.muted")),
					]}
				>
					{icon}
					<span id={`${base}-field`}>{label}</span>
				</span>
				<span id={`${base}-operator`} data-slot="operator" mix={[...segment, fg("neutral.muted")]}>
					{operator}
				</span>
				{popoverId ? (
					<button
						type="button"
						commandfor={popoverId}
						command="toggle-popover"
						data-slot="values"
						mix={[
							...segment,
							minIs(0),
							raw({ border: 0, font: "inherit" }),
							bg("transparent"),
							fg("neutral.emphasis"),
							cursor("pointer"),
							hover(bg("neutral.bg-tint-hover")),
							focusVisible(outline({ color: "brand.ring", offset: -2 })),
						]}
					>
						{summary}
					</button>
				) : (
					<span data-slot="values" mix={[...segment, minIs(0), fg("neutral.emphasis")]}>
						{summary}
					</span>
				)}
				<a
					href={removeFilterHref(context.url, name)}
					data-rmx-prefetch={context.prefetch}
					data-rmx-target={context.target}
					aria-labelledby={`${base}-remove ${base}-field ${base}-values`}
					data-slot="remove"
					mix={[
						...segment,
						shrink(0),
						pi(1.5),
						fg("neutral.muted"),
						hover([fg("neutral.emphasis"), bg("neutral.bg-tint-hover")]),
						focusVisible(outline({ color: "brand.ring", offset: -2 })),
					]}
				>
					<span id={`${base}-remove`} mix={[visuallyHidden()]}>
						{words.removeLabel}
					</span>
					<XIcon size={14} aria-hidden="true" />
				</a>
			</span>
		);
	};
}

/**
 * Renders "Clear filters" with its key cap. It is a link to the URL without any filter, and
 * once hydrated Escape follows it whenever nothing on the page claims the key first.
 *
 * @example <FilterBarClear href={clearFiltersHref(url, ["status", "q"])} label="Clear filters" keyHint="Esc" />
 */
export const FilterBarClear: EntryComponent<FilterBar.ClearProps> = clientEntry(
	"@sdxc/ui/app/filter-bar#FilterBarClear",
	function FilterBarClear(handle: Handle<FilterBar.ClearProps>) {
		return () => {
			let { href, label, keyHint, prefetch, target } = handle.props;
			return (
				<a
					href={href}
					data-rmx-prefetch={prefetch}
					data-rmx-target={target}
					data-slot="filter-bar-clear"
					aria-keyshortcuts="Escape"
					mix={[
						escapeLink(),
						interactiveTransition(),
						inlineFlex(),
						items("center"),
						gap(2),
						bs(7),
						pi(2),
						rounded("md"),
						fg("neutral"),
						textDecoration("none"),
						nowrap(),
						hover([fg("neutral.emphasis"), bg("neutral.bg-tint-hover")]),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
					]}
				>
					{label}
					<Keyboard aria-hidden="true" mix={[raw({ marginInlineStart: 0 })]}>
						{keyHint}
					</Keyboard>
				</a>
			);
		};
	},
);

/**
 * Renders a facet's Apply button, submitting the bar's form. Once hydrated, the submit also
 * closes the popover holding it, so the visitor lands on the filtered page with nothing open.
 *
 * @example <FilterBarApply formId="monitors-filters" label="Apply" />
 */
export const FilterBarApply: EntryComponent<FilterBar.ApplyProps> = clientEntry(
	"@sdxc/ui/app/filter-bar#FilterBarApply",
	function FilterBarApply(handle: Handle<FilterBar.ApplyProps>) {
		return () => (
			<Button
				type="submit"
				form={handle.props.formId}
				size="sm"
				color="brand"
				mix={[closePopoverOnSubmit()]}
			>
				{handle.props.label}
			</Button>
		);
	},
);
