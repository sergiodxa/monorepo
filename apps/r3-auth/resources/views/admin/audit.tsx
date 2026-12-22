/**
 * The audit log: filters above a list, newest first. What somebody did in one visit is one line that
 * opens on everything in it, and whatever stands alone is a line of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { ScrollTextIcon } from "@sdxc/icons";
import { Empty, FilterBar, SettingsSection } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";
import type { AuditItem } from "~/app/http/view-models/audit";

import AdminLayout from "~/resources/layouts/admin";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import { AuditEntry } from "~/resources/views/admin/audit-entry";
import { AuditVisit } from "~/resources/views/admin/audit-visit";
import ListPagination from "~/resources/views/admin/pagination";

namespace AuditView {
	/** The filters, filled from the page's address. */
	export interface Filters {
		url: URL;
		locale: string;
		/** Names the toolbar for assistive technology. */
		label: string;
		/** The search for a person, or `null` on a page about one. */
		search: { label: string; placeholder: string } | null;
		/** The apps to choose from, or `null` on a page about one. */
		apps: { label: string; options: { value: string; label: string }[] } | null;
		apply: string;
		is: string;
		isAnyOf: string;
		remove: string;
		clear: string;
		/** How many entries there are. */
		status: string;
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		/** Words each entry around the people and apps it links. */
		intl: I18n<any>;
		items: AuditItem[];
		pagination: AdminView.Pagination;
		filters: Filters;
		labels: { refused: string; matched: string; empty: { title: string; description: string } };
	}
}

/** Renders the filters over the entries, or why there are none. */
export default function AuditView(handle: Handle<AuditView.Props>) {
	return () => {
		let { chrome, assets, intl, items, pagination, filters, labels } = handle.props;
		let { search, apps } = filters;

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				<FilterBar id="audit" url={filters.url} locale={filters.locale}>
					<FilterBar.Toolbar aria-label={filters.label}>
						{search && (
							<FilterBar.Search aria-label={search.label} placeholder={search.placeholder} />
						)}
						{apps && (
							<FilterBar.Facets>
								<FilterBar.Facet name="app" label={apps.label}>
									{apps.options.map((option) => (
										<FilterBar.Option value={option.value}>{option.label}</FilterBar.Option>
									))}
									<FilterBar.Apply>{filters.apply}</FilterBar.Apply>
								</FilterBar.Facet>
							</FilterBar.Facets>
						)}
						<FilterBar.Status>{filters.status}</FilterBar.Status>
					</FilterBar.Toolbar>
					<FilterBar.Chips
						isLabel={filters.is}
						isAnyOfLabel={filters.isAnyOf}
						removeLabel={filters.remove}
					>
						<FilterBar.Clear>{filters.clear}</FilterBar.Clear>
					</FilterBar.Chips>
				</FilterBar>
				{items.length === 0 ? (
					<Empty>
						<Empty.Icon>
							<ScrollTextIcon size={20} />
						</Empty.Icon>
						<Empty.Title>{labels.empty.title}</Empty.Title>
						<Empty.Description>{labels.empty.description}</Empty.Description>
					</Empty>
				) : (
					<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
						<SettingsSection.Card role="list" aria-labelledby={PAGE_TITLE_ID}>
							{items.map((item) =>
								item.kind === "visit" ? (
									<AuditVisit
										visit={item}
										intl={intl}
										refused={labels.refused}
										matched={labels.matched}
									/>
								) : (
									<AuditEntry row={item.row} intl={intl} refused={labels.refused} />
								),
							)}
						</SettingsSection.Card>
						<ListPagination pagination={pagination} />
					</SettingsSection>
				)}
			</AdminLayout>
		);
	};
}
