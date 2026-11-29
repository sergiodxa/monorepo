/**
 * The list toolbars the demo apps repeat on every list screen, assembled from `@sdxc/ui/app`'s
 * filter bar, selection bar, view options and auto-refresh parts. Each screen hands over its
 * tabs, facets, actions and copy as data, and these lay the parts out the same way everywhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { AutoRefresh } from "@sdxc/ui/app/auto-refresh";
import { FilterBar } from "@sdxc/ui/app/filter-bar";
import { SelectionBar } from "@sdxc/ui/app/selection-bar";
import { ViewOptions } from "@sdxc/ui/app/view-options";

/** Data and copy types for {@link DemoFilterBar}. */
export namespace DemoFilterBar {
	/** A count tab: a saved slice of the list, linked rather than filtered. */
	export interface Tab {
		label: string;
		count?: number;
		href: string;
		current?: boolean;
	}

	/** One value a facet filters by. */
	export interface Option {
		value: string;
		label: string;
		count?: number;
		icon?: RemixNode;
	}

	/** A filterable field, written to the URL as one repeated parameter. */
	export interface Facet {
		name: string;
		label: string;
		options: Option[];
		icon?: RemixNode;
	}

	/** The search field; its label is its accessible name and names its chip. */
	export interface Search {
		id?: string;
		name?: string;
		label: string;
		placeholder?: string;
	}

	/** The sort orders, the first group of the View menu. */
	export interface Sort {
		name?: string;
		label: string;
		options: { value: string; label: string }[];
		defaultValue: string;
	}

	/** Every string the bar shows or announces. */
	export interface Labels {
		toolbar: string;
		tabs: string;
		filters: string;
		options: string;
		apply: string;
		is: string;
		isAnyOf: string;
		clear: string;
		/** Read before a chip's field and values on its remove link, such as "Remove". */
		remove: string;
	}

	/** Props accepted by {@link DemoFilterBar}. */
	export interface Props {
		id: string;
		url: URL | string;
		locale?: string;
		prefetch?: FilterBar.Prefetch;
		target?: string;
		action?: string;
		tabs?: Tab[];
		facets?: Facet[];
		search?: Search;
		sort?: Sort;
		/** The View menu's groups after sort. */
		options?: RemixNode;
		/** Quiet text at the row's end, hidden on a narrow bar. */
		status?: RemixNode;
		collapse?: boolean;
		labels: Labels;
		/** Styles for the bar's root. */
		mix?: FilterBar.Props["mix"];
	}
}

/**
 * A demo list's filter bar: count tabs, search, facets, status and a View menu of sort and
 * other groups in one toolbar, and the applied filters as chips below it.
 *
 * @param handle Runtime handle carrying the list's data and copy.
 * @returns The render function producing the bar.
 * @example <DemoFilterBar id="issues" url={url} facets={facets} labels={FILTER_LABELS} />
 */
export function DemoFilterBar(handle: Handle<DemoFilterBar.Props>) {
	return () => {
		let { id, url, locale, prefetch, target, action, tabs, facets = [], search } = handle.props;
		let { sort, options, status, collapse, labels, mix } = handle.props;
		return (
			<FilterBar
				id={id}
				url={url}
				locale={locale}
				prefetch={prefetch}
				target={target}
				action={action}
				mix={mix}
			>
				<FilterBar.Toolbar aria-label={labels.toolbar}>
					{tabs?.length ? (
						<FilterBar.Tabs aria-label={labels.tabs}>
							{tabs.map((tab) => (
								<FilterBar.Tab href={tab.href} count={tab.count} current={tab.current}>
									{tab.label}
								</FilterBar.Tab>
							))}
						</FilterBar.Tabs>
					) : null}
					{search ? (
						<FilterBar.Search
							id={search.id}
							name={search.name}
							aria-label={search.label}
							placeholder={search.placeholder}
						/>
					) : null}
					{facets.length ? (
						<FilterBar.Facets collapse={collapse}>
							<FilterBar.FacetsTrigger>{labels.filters}</FilterBar.FacetsTrigger>
							{facets.map((facet) => (
								<FilterBar.Facet name={facet.name} label={facet.label} icon={facet.icon}>
									{facet.options.map((option) => (
										<FilterBar.Option value={option.value} count={option.count} icon={option.icon}>
											{option.label}
										</FilterBar.Option>
									))}
									<FilterBar.Apply>{labels.apply}</FilterBar.Apply>
								</FilterBar.Facet>
							))}
						</FilterBar.Facets>
					) : null}
					{status ? <FilterBar.Status>{status}</FilterBar.Status> : null}
					{sort || options ? (
						<>
							<FilterBar.ViewTrigger>{labels.options}</FilterBar.ViewTrigger>
							<FilterBar.ViewMenu aria-label={labels.options}>
								{sort ? (
									<FilterBar.Sort name={sort.name} defaultValue={sort.defaultValue}>
										<FilterBar.SortLabel>{sort.label}</FilterBar.SortLabel>
										{sort.options.map((option) => (
											<FilterBar.SortOption value={option.value}>
												{option.label}
											</FilterBar.SortOption>
										))}
									</FilterBar.Sort>
								) : null}
								{options}
							</FilterBar.ViewMenu>
						</>
					) : null}
				</FilterBar.Toolbar>
				<FilterBar.Chips
					isLabel={labels.is}
					isAnyOfLabel={labels.isAnyOf}
					removeLabel={labels.remove}
				>
					<FilterBar.Clear>{labels.clear}</FilterBar.Clear>
				</FilterBar.Chips>
			</FilterBar>
		);
	};
}

/** Data and copy types for {@link DemoSelectionBar}. */
export namespace DemoSelectionBar {
	/** A bulk action: a submit button for the form holding the rows' checkboxes. */
	export interface Action {
		label: string;
		key?: string;
		icon?: RemixNode;
		formAction?: string;
		formMethod?: "get" | "post";
		name?: string;
		value?: string;
		danger?: boolean;
	}

	/** What the bar shows while nothing is selected. */
	export interface Pagination {
		summary: RemixNode;
		previous?: string;
		next?: string;
	}

	/** Every string the bar shows or announces. */
	export interface Labels {
		toolbar: string;
		clear: string;
		selected: string;
		cleared: string;
		previous: string;
		next: string;
	}

	/** Props accepted by {@link DemoSelectionBar}. */
	export interface Props {
		target: string;
		form?: string;
		pagination?: Pagination;
		actions?: Action[];
		locale?: string;
		labels: Labels;
		/** Styles for the bar's root. */
		mix?: SelectionBar.Props["mix"];
	}
}

/**
 * A demo list's footer: the page range and links, turning into the count and bulk actions once
 * rows are checked.
 *
 * @param handle Runtime handle carrying the list's pagination, actions and copy.
 * @returns The render function producing the bar.
 * @example <DemoSelectionBar target="rows" actions={actions} labels={SELECTION_LABELS} />
 */
export function DemoSelectionBar(handle: Handle<DemoSelectionBar.Props>) {
	return () => {
		let { target, form, pagination, actions = [], locale, labels, mix } = handle.props;
		return (
			<SelectionBar
				target={target}
				form={form}
				locale={locale}
				aria-label={labels.toolbar}
				selectedLabel={labels.selected}
				clearedLabel={labels.cleared}
				mix={mix}
			>
				{pagination ? (
					<SelectionBar.Pagination>
						<SelectionBar.Summary>{pagination.summary}</SelectionBar.Summary>
						<SelectionBar.Previous href={pagination.previous} aria-label={labels.previous} />
						<SelectionBar.Next href={pagination.next} aria-label={labels.next} />
					</SelectionBar.Pagination>
				) : null}
				<SelectionBar.Selection clearLabel={labels.clear}>
					{actions.map((action) => (
						<SelectionBar.Action
							shortcut={action.key}
							formAction={action.formAction}
							formMethod={action.formMethod ?? "post"}
							name={action.name}
							value={action.value}
							danger={action.danger}
						>
							{action.icon}
							{action.label}
						</SelectionBar.Action>
					))}
				</SelectionBar.Selection>
			</SelectionBar>
		);
	};
}

/** Data and copy types for {@link DemoViewOptions}. */
export namespace DemoViewOptions {
	/** One choice of a field. */
	export interface Choice {
		value: string;
		label: string;
		icon?: RemixNode;
	}

	/** A single-choice field. */
	export interface Field {
		name?: string;
		options: Choice[];
		defaultValue: string;
	}

	/** The visible-properties field. */
	export interface Properties {
		name?: string;
		options: Choice[];
		defaultValue: string[];
	}

	/** Every string the form shows. */
	export interface Labels {
		trigger: string;
		layout: string;
		grouping: string;
		ordering: string;
		density: string;
		properties: string;
		apply: string;
		setDefault: string;
	}

	/** Props accepted by {@link DemoViewOptions}; it draws inline, for a View menu. */
	export interface Props {
		id: string;
		url: URL | string;
		action?: string;
		target?: string;
		layout?: Field;
		grouping?: Field;
		ordering?: Field;
		density?: Field;
		properties?: Properties;
		setDefault?: { action: string };
		labels: Labels;
	}
}

/**
 * A demo list's display form, drawn inline for a View menu: each field it is given as a labelled
 * row, then Apply and, with `setDefault`, Set as default.
 *
 * @param handle Runtime handle carrying the fields and copy.
 * @returns The render function producing the form.
 * @example <DemoViewOptions id="view" url={url} density={density} labels={VIEW_LABELS} />
 */
export function DemoViewOptions(handle: Handle<DemoViewOptions.Props>) {
	return () => {
		let { id, url, action, target, layout, grouping, ordering, density, properties } = handle.props;
		let { setDefault, labels } = handle.props;
		return (
			<ViewOptions id={id} url={url} action={action} target={target} aria-label={labels.trigger}>
				{layout ? (
					<SegmentedField name={layout.name ?? "layout"} label={labels.layout} field={layout} />
				) : null}
				{grouping ? (
					<SelectField name={grouping.name ?? "group"} label={labels.grouping} field={grouping} />
				) : null}
				{ordering ? (
					<SelectField name={ordering.name ?? "order"} label={labels.ordering} field={ordering} />
				) : null}
				{density ? (
					<SegmentedField name={density.name ?? "density"} label={labels.density} field={density} />
				) : null}
				{properties ? (
					<ViewOptions.Field>
						<ViewOptions.Label>{labels.properties}</ViewOptions.Label>
						<ViewOptions.Chips
							name={properties.name ?? "props"}
							defaultValue={properties.defaultValue}
						>
							{properties.options.map((choice) => (
								<ViewOptions.Option value={choice.value}>
									{choice.icon}
									{choice.label}
								</ViewOptions.Option>
							))}
						</ViewOptions.Chips>
					</ViewOptions.Field>
				) : null}
				<ViewOptions.Actions>
					{setDefault ? (
						<ViewOptions.SetDefault action={setDefault.action}>
							{labels.setDefault}
						</ViewOptions.SetDefault>
					) : null}
					<ViewOptions.Apply>{labels.apply}</ViewOptions.Apply>
				</ViewOptions.Actions>
			</ViewOptions>
		);
	};
}

/** Props for {@link SegmentedField} and {@link SelectField}. */
interface FieldRowProps {
	name: string;
	label: string;
	field: DemoViewOptions.Field;
}

/** A single-choice field as a labelled segmented control, a glyph choice keeping its name hidden. */
function SegmentedField(handle: Handle<FieldRowProps>) {
	return () => {
		let { name, label, field } = handle.props;
		return (
			<ViewOptions.Field>
				<ViewOptions.Label>{label}</ViewOptions.Label>
				<ViewOptions.Segmented name={name} defaultValue={field.defaultValue}>
					{field.options.map((choice) =>
						choice.icon ? (
							<ViewOptions.Option value={choice.value} label={choice.label}>
								{choice.icon}
							</ViewOptions.Option>
						) : (
							<ViewOptions.Option value={choice.value}>{choice.label}</ViewOptions.Option>
						),
					)}
				</ViewOptions.Segmented>
			</ViewOptions.Field>
		);
	};
}

/** A single-choice field with many choices as a labelled select. */
function SelectField(handle: Handle<FieldRowProps>) {
	return () => {
		let { name, label, field } = handle.props;
		return (
			<ViewOptions.Field>
				<ViewOptions.Label>{label}</ViewOptions.Label>
				<ViewOptions.Select name={name} defaultValue={field.defaultValue}>
					{field.options.map((choice) => (
						<ViewOptions.Option value={choice.value}>{choice.label}</ViewOptions.Option>
					))}
				</ViewOptions.Select>
			</ViewOptions.Field>
		);
	};
}

/** Data and copy types for {@link DemoAutoRefresh}. */
export namespace DemoAutoRefresh {
	/** An interval the control offers. */
	export interface Option {
		value: number;
		label: string;
	}

	/** Every string the control shows. */
	export interface Labels {
		trigger: string;
		/** The status line, with `{time}` where the last-fetched time goes. */
		updated: string;
	}

	/** Props accepted by {@link DemoAutoRefresh}. */
	export interface Props extends Omit<AutoRefresh.Props, "children"> {
		options: Option[];
		/**
		 * `"choices"` draws the intervals as a row for a View menu, `"status"` the time alone, and
		 * `"all"` the interval menu and the time.
		 *
		 * @default "all"
		 */
		show?: "all" | "choices" | "status";
		labels: Labels;
	}
}

/**
 * A demo list's auto-refresh: its intervals as a menu or a row of choices, or the time the list
 * was fetched, which reloads it on the interval in force.
 *
 * @param handle Runtime handle carrying the intervals, the part to draw and the copy.
 * @returns The render function producing the control.
 * @example <DemoAutoRefresh {...refresh} show="status" />
 */
export function DemoAutoRefresh(handle: Handle<DemoAutoRefresh.Props>) {
	return () => {
		let { options, show = "all", labels, ...rest } = handle.props;
		let choices = options.map((option) => (
			<AutoRefresh.Option value={option.value}>{option.label}</AutoRefresh.Option>
		));
		if (show === "status") {
			return (
				<AutoRefresh {...rest}>
					<AutoRefresh.Status label={labels.updated} />
				</AutoRefresh>
			);
		}
		if (show === "choices") {
			return (
				<AutoRefresh {...rest}>
					<AutoRefresh.Choices>
						<AutoRefresh.Label>{labels.trigger}</AutoRefresh.Label>
						{choices}
					</AutoRefresh.Choices>
				</AutoRefresh>
			);
		}
		let current = rest.value ?? rest.defaultValue ?? 0;
		return (
			<AutoRefresh {...rest}>
				<AutoRefresh.Trigger>
					{labels.trigger}
					<AutoRefresh.Value>
						{options.find((option) => option.value === current)?.label ?? ""}
					</AutoRefresh.Value>
				</AutoRefresh.Trigger>
				<AutoRefresh.Menu aria-label={labels.trigger}>{choices}</AutoRefresh.Menu>
				<AutoRefresh.Status label={labels.updated} />
			</AutoRefresh>
		);
	};
}
