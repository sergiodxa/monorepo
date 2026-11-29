/**
 * The filter bar every signed-in list shares, assembled from `@sdxc/ui/app`'s filter bar parts:
 * a search field and facets that fold behind "Filters" on a narrow screen, with applied filters
 * as chips. The shared copy is translated here, so a list names only its own search and facets.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { FilterBar } from "@sdxc/ui/app";

/** One value a facet filters by. */
export interface ListFacetOption {
	value: string;
	label: string;
	/** Rows holding the value in the current results. */
	count?: number;
	/** A status dot drawn before the label, decorative. */
	icon?: RemixNode;
}

/** A filterable field, written to the URL as one repeated parameter. */
export interface ListFacet {
	name: string;
	label: string;
	options: ListFacetOption[];
}

/** Props accepted by {@link ListFilterBar}. */
export interface ListFilterBarProps {
	/** The bar's id; its search field is `${id}-search`, which the list's `/` key focuses. */
	id: string;
	url: URL;
	locale: string;
	/** The toolbar's accessible name, such as "Filter monitors". */
	toolbar: string;
	/** The search field; its label also names its chip. */
	search?: { name?: string; label: string; placeholder: string };
	facets: ListFacet[];
	/** Folds the facets behind one "Filters" popover while the bar is narrow. */
	collapse?: boolean;
	/** The request's translator, unprefixed. */
	t: Translate;
}

/**
 * A signed-in list's filter bar: search, facets and the applied filters as chips, each facet's
 * picker applying the whole view through one GET form.
 *
 * @param handle Runtime handle carrying the list's search and facets.
 * @returns The render function producing the bar.
 * @example <ListFilterBar id="cron-jobs" url={ctx.url} locale={ctx.locale} toolbar="Filter jobs" facets={facets} t={ctx.intl.t} />
 */
export function ListFilterBar(handle: Handle<ListFilterBarProps>) {
	return () => {
		let { id, url, locale, toolbar, search, facets, collapse, t } = handle.props;
		let apply = t("app.layout.filters.apply");
		return (
			<FilterBar id={id} url={url} locale={locale}>
				<FilterBar.Toolbar aria-label={toolbar}>
					{search ? (
						<FilterBar.Search
							name={search.name}
							aria-label={search.label}
							placeholder={search.placeholder}
						/>
					) : null}
					<FilterBar.Facets collapse={collapse}>
						<FilterBar.FacetsTrigger>{t("app.layout.filters.filters")}</FilterBar.FacetsTrigger>
						{facets.map((facet) => (
							<FilterBar.Facet name={facet.name} label={facet.label}>
								{facet.options.map((option) => (
									<FilterBar.Option value={option.value} count={option.count} icon={option.icon}>
										{option.label}
									</FilterBar.Option>
								))}
								<FilterBar.Apply>{apply}</FilterBar.Apply>
							</FilterBar.Facet>
						))}
					</FilterBar.Facets>
				</FilterBar.Toolbar>
				<FilterBar.Chips
					isLabel={t("app.layout.filters.is")}
					isAnyOfLabel={t("app.layout.filters.isAnyOf")}
					removeLabel={t("app.layout.filters.remove")}
				>
					<FilterBar.Clear>{t("app.layout.filters.clear")}</FilterBar.Clear>
				</FilterBar.Chips>
			</FilterBar>
		);
	};
}
