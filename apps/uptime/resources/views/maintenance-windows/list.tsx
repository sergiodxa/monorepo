/**
 * The team's maintenance windows, grouped into the ones under way, the ones ahead and the past ones. A
 * window under way can be ended from its row without opening it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { PlusIcon, WrenchIcon } from "@sdxc/icons";
import { hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { fontSize, weight } from "@sdxc/u/typography";
import { Badge, Button, LinkButton } from "@sdxc/ui";
import { Empty, Table } from "@sdxc/ui/app";

import type { ScopeMonitorGroup } from "~/app/services/scope-monitors";
import type { SelectMaintenanceWindow } from "~/database/schema";

import { isActiveAt } from "~/app/models/maintenance-windows";
import { storedMonitorScope } from "~/app/services/monitor-scope";
import { badgeVariant } from "~/resources/components/badge";
import ClippedText from "~/resources/components/clipped-text";
import RecordName from "~/resources/components/record-name";
import { hugWhenNarrow, wideOnly, wrapWhenNarrow } from "~/resources/views/shared/narrow-table";
import routes from "~/routes/web";

export namespace MaintenanceWindowListView {
	export interface Props {
		/** Every maintenance window of the team, in the order each group lists them. */
		windows: SelectMaintenanceWindow[];
		/** The team's monitors grouped by kind, which name what each window covers. */
		scopeGroups: ScopeMonitorGroup[];
		team: { slug: string };
		intl: I18n;
		locale: string;
		/** The moment that decides each window's group and its times read relative to. */
		now: number;
	}
}

/** Renders the groups that hold a window, or what windows are for when the team has none. */
export default function MaintenanceWindowListView(handle: Handle<MaintenanceWindowListView.Props>) {
	return () => {
		let { windows, scopeGroups, team, intl, locale, now } = handle.props;
		let newHref = routes.app.team.maintenanceWindows.new.href({ team: team.slug });
		let monitorNamesById = new Map(
			scopeGroups.flatMap((group) => group.monitors.map((monitor) => [monitor.id, monitor.name])),
		);

		/** How one window's coverage reads in the table: a monitor's name, a type, or everything. */
		function scopeLabel(window: SelectMaintenanceWindow): string {
			let scope = storedMonitorScope(window);
			if (scope.monitorType === null) return intl.t("page.maintenance.table.allMonitors");
			if (scope.monitorId === null) {
				return intl.t(`components.monitorScope.allOfType.${scope.monitorType}`);
			}

			return (
				monitorNamesById.get(scope.monitorId) ?? intl.t("page.maintenance.table.unknownMonitor")
			);
		}

		let active = windows.filter((window) => isActiveAt(window, now));
		let upcoming = windows.filter((window) => !active.includes(window) && window.starts_at > now);
		let past = windows.filter((window) => !active.includes(window) && !upcoming.includes(window));

		let sections = [
			{ key: "active", title: intl.t("page.maintenance.tabs.active"), windows: active },
			{
				key: "upcoming",
				title: intl.t("page.maintenance.tabs.upcoming"),
				windows: upcoming,
			},
			{ key: "past", title: intl.t("page.maintenance.tabs.past"), windows: past },
		];

		return windows.length === 0 ? (
			<Empty kind="first-run">
				<Empty.Icon>
					<WrenchIcon size={24} strokeWidth={1.5} />
				</Empty.Icon>
				<Empty.Title>{intl.t("page.maintenance.empty.title")}</Empty.Title>
				<Empty.Description>{intl.t("page.maintenance.empty.description")}</Empty.Description>
				<Empty.Action>
					<LinkButton href={newHref}>
						<PlusIcon size={16} strokeWidth={1.5} />
						{intl.t("page.maintenance.empty.cta")}
					</LinkButton>
				</Empty.Action>
			</Empty>
		) : (
			<div mix={[vstack({ gap: 8 })]}>
				{sections.map((section) => {
					if (section.windows.length === 0) return null;

					/** A phone has room for one of the two: when it begins while it is ahead, else when it ends. */
					let startsMix = [section.key === "upcoming" ? hugWhenNarrow() : wideOnly()];
					let endsMix = [section.key === "upcoming" ? wideOnly() : hugWhenNarrow()];
					let headingId = `maintenance-${section.key}-heading`;

					return (
						<section key={section.key} mix={[vstack({ gap: 3 })]}>
							<h2 id={headingId} mix={[m(0), fontSize("base"), weight("semibold")]}>
								{section.title}
							</h2>
							<Table.Container>
								<Table aria-labelledby={headingId}>
									<Table.Header>
										<Table.Row>
											<Table.Column>{intl.t("page.maintenance.table.columns.name")}</Table.Column>
											<Table.Column mix={[wideOnly()]}>
												{intl.t("page.maintenance.table.columns.scope")}
											</Table.Column>
											<Table.Column mix={startsMix}>
												{intl.t("page.maintenance.table.columns.starts")}
											</Table.Column>
											<Table.Column mix={endsMix}>
												{intl.t("page.maintenance.table.columns.ends")}
											</Table.Column>
											<Table.ActionsColumn
												label={intl.t("page.maintenance.table.columns.actions")}
											/>
										</Table.Row>
									</Table.Header>
									<Table.Body>
										{section.windows.map((window) => {
											let editHref = routes.app.team.maintenanceWindows.edit.href({
												team: team.slug,
												windowId: window.id,
											});

											return (
												<Table.Row key={window.id}>
													<Table.Cell>
														<div mix={[hstack({ gap: 2, align: "center" }), wrapWhenNarrow()]}>
															<Table.RowLink href={editHref}>
																<RecordName text={window.name} />
															</Table.RowLink>
															{window.is_recurring && (
																<Badge {...badgeVariant("neutral")}>
																	{intl.t("page.maintenance.table.recurring")}
																</Badge>
															)}
															{window.ended_early_at !== null && (
																<Badge {...badgeVariant("neutral")}>
																	{intl.t("page.maintenance.table.endedEarly")}
																</Badge>
															)}
														</div>
													</Table.Cell>
													<Table.Cell mix={[wideOnly()]}>
														<ClippedText text={scopeLabel(window)} />
													</Table.Cell>
													<Table.DateCell
														mix={startsMix}
														date={window.starts_at}
														now={now}
														locale={locale}
														local
													/>
													<Table.DateCell
														mix={endsMix}
														date={window.ended_early_at ?? window.ends_at}
														now={now}
														locale={locale}
														local
													/>
													<Table.Actions>
														<LinkButton href={editHref} size="sm" variant="ghost" color="neutral">
															{intl.t("page.maintenance.table.edit")}
														</LinkButton>
														{section.key === "active" && window.ended_early_at === null && (
															<form
																method="post"
																action={routes.actions.maintenanceWindow.end.href({
																	team: team.slug,
																})}
															>
																<input type="hidden" name="window_id" value={window.id} />
																<Button type="submit" size="sm" variant="ghost" color="neutral">
																	{intl.t("page.maintenance.table.actions.end")}
																</Button>
															</form>
														)}
													</Table.Actions>
												</Table.Row>
											);
										})}
									</Table.Body>
								</Table>
							</Table.Container>
						</section>
					);
				})}
			</div>
		);
	};
}
