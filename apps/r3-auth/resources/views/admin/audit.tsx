/**
 * The audit log: filters above a list of sentences, newest first. Each one says who did what to
 * whom, with a quiet line under it for how and from where, and a badge when it was refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import {
	CircleQuestionMarkIcon,
	ScrollTextIcon,
	ServerIcon,
	TerminalIcon,
	UserXIcon,
} from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { mis } from "@sdxc/u/size";
import { Avatar, Badge, Logo } from "@sdxc/ui";
import { Empty, FilterBar, SettingsSection } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";
import type { AuditMention as Mention, AuditRow } from "~/app/http/view-models/audit";

import FallbackImage from "~/resources/components/fallback-image";
import { RowEnd } from "~/resources/components/row-end";
import AdminLayout from "~/resources/layouts/admin";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import { AuditMention } from "~/resources/views/admin/audit-mention";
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
		rows: AuditRow[];
		pagination: AdminView.Pagination;
		filters: Filters;
		labels: { refused: string; empty: { title: string; description: string } };
	}
}

/** The icon of an actor with no picture. */
const ACTOR_ICONS = {
	command: TerminalIcon,
	system: ServerIcon,
	stranger: CircleQuestionMarkIcon,
	deletedPerson: UserXIcon,
} as const;

/** Who did it, at a glance: their picture, or an icon for whoever has none. */
function ActorPicture(handle: Handle<{ actor: Mention }>) {
	return () => {
		let { actor } = handle.props;
		if (actor.kind === "person") {
			return (
				<Avatar>
					<FallbackImage src={actor.picture} />
					<Avatar.Fallback aria-hidden="true">{actor.letter}</Avatar.Fallback>
				</Avatar>
			);
		}
		if (actor.kind === "app" || actor.kind === "deletedApp") return null;
		let Icon = ACTOR_ICONS[actor.kind];
		return (
			<Logo>
				<Logo.Fallback>
					<Icon size={18} aria-hidden="true" />
				</Logo.Fallback>
			</Logo>
		);
	};
}

/** One entry as a row of the list. */
function AuditItem(handle: Handle<{ row: AuditRow; intl: I18n<any>; refused: string }>) {
	return () => {
		let { row, intl, refused } = handle.props;
		return (
			<SettingsSection.Row layout="action" role="listitem">
				<SettingsSection.Media>
					<ActorPicture actor={row.actor} />
				</SettingsSection.Media>
				<SettingsSection.Label mix={[raw({ overflowWrap: "anywhere", fontWeight: "normal" })]}>
					{row.action ? (
						<Trans
							intl={intl}
							i18nKey={`admin.audit.sentences.${row.action}`}
							values={row.values}
							components={{
								actor: <AuditMention mention={row.actor} />,
								subject: <AuditMention mention={row.subject} />,
								client: <AuditMention mention={row.client} />,
							}}
						/>
					) : (
						row.code
					)}
					{row.refused && (
						<Badge color="danger" variant="secondary" mix={[mis(2)]}>
							{refused}
						</Badge>
					)}
				</SettingsSection.Label>
				{row.facts.length > 0 && (
					<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
						{row.facts.join(" · ")}
					</SettingsSection.Help>
				)}
				<RowEnd date={row.at} />
			</SettingsSection.Row>
		);
	};
}

/** Renders the filters over the entries, or why there are none. */
export default function AuditView(handle: Handle<AuditView.Props>) {
	return () => {
		let { chrome, assets, intl, rows, pagination, filters, labels } = handle.props;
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
				{rows.length === 0 ? (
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
							{rows.map((row) => (
								<AuditItem row={row} intl={intl} refused={labels.refused} />
							))}
						</SettingsSection.Card>
						<ListPagination pagination={pagination} />
					</SettingsSection>
				)}
			</AdminLayout>
		);
	};
}
