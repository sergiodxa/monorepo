/**
 * The team's alerts: what each one watches, the channel it goes out on, whether it tells about
 * recoveries and how often it may repeat. An alert whose channel stopped existing says so and why.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { BellIcon, PlusIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { fontSize, overflowWrap, whiteSpace } from "@sdxc/u/typography";
import { Badge, LinkButton } from "@sdxc/ui";
import { Empty, Table } from "@sdxc/ui/app";

import type { ScopeMonitorGroup } from "~/app/services/scope-monitors";
import type { SelectAlert } from "~/database/schema";

import { storedMonitorScope } from "~/app/services/monitor-scope";
import { badgeVariant } from "~/resources/components/badge";
import ClippedText from "~/resources/components/clipped-text";
import RecordName from "~/resources/components/record-name";
import { NARROW_TABLE, hugWhenNarrow, wideOnly } from "~/resources/views/shared/narrow-table";
import routes from "~/routes/web";

export namespace AlertListView {
	export interface Props {
		/** Every alert of the team, in the order to list them. */
		alerts: SelectAlert[];
		/** The team's monitors grouped by kind, which name what each alert watches. */
		scopeGroups: ScopeMonitorGroup[];
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the alerts, or what alerts are for when the team has none. */
export default function AlertListView(handle: Handle<AlertListView.Props>) {
	return () => {
		let { alerts, scopeGroups, team, intl } = handle.props;
		let monitorNamesById = new Map(
			scopeGroups.flatMap((group) => group.monitors.map((monitor) => [monitor.id, monitor.name])),
		);

		/** How one alert's scope reads in the table: a monitor's name, a type, or team-wide. */
		function scopeLabel(alert: SelectAlert): string {
			let scope = storedMonitorScope(alert);
			if (scope.monitorType === null) return intl.t("page.alerts.table.scope.teamWide");
			if (scope.monitorId === null) {
				return intl.t(`page.alerts.table.scope.allOfType.${scope.monitorType}`);
			}

			return (
				monitorNamesById.get(scope.monitorId) ?? intl.t("page.alerts.table.scope.unknownMonitor")
			);
		}

		/** A zero cooldown still repeats at the dispatch floor, so it reads as the fastest allowed. */
		function cooldownLabel(minutes: number): string {
			if (minutes === 0) return intl.t("page.alerts.table.cooldown.none");
			return intl.t("page.alerts.table.cooldown.minutes", { count: minutes });
		}

		return alerts.length === 0 ? (
			<Empty kind="first-run">
				<Empty.Icon>
					<BellIcon size={24} strokeWidth={1.5} />
				</Empty.Icon>
				<Empty.Title>{intl.t("page.alerts.empty.title")}</Empty.Title>
				<Empty.Description>{intl.t("page.alerts.empty.description")}</Empty.Description>
				<Empty.Action>
					<LinkButton href={routes.app.team.alerts.new.href({ team: team.slug })}>
						<PlusIcon size={16} strokeWidth={1.5} />
						{intl.t("page.alerts.empty.cta")}
					</LinkButton>
				</Empty.Action>
			</Empty>
		) : (
			<Table.Container>
				<Table aria-label={intl.t("page.alerts.table.label")}>
					<Table.Header>
						<Table.Row>
							<Table.Column>{intl.t("page.alerts.table.columns.name")}</Table.Column>
							<Table.Column mix={[wideOnly()]}>
								{intl.t("page.alerts.table.columns.scope")}
							</Table.Column>
							<Table.Column mix={[hugWhenNarrow()]}>
								{intl.t("page.alerts.table.columns.strategy")}
							</Table.Column>
							<Table.Column mix={[wideOnly()]}>
								{intl.t("page.alerts.table.columns.notifyOnRecovery")}
							</Table.Column>
							<Table.Column numeric mix={[wideOnly()]}>
								{intl.t("page.alerts.table.columns.cooldown")}
							</Table.Column>
							<Table.ActionsColumn label={intl.t("page.alerts.table.columns.actions")} />
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{alerts.map((alert) => {
							let editHref = routes.app.team.alerts.edit.href({
								team: team.slug,
								alertId: alert.id,
							});

							return (
								<Table.Row key={alert.id}>
									<Table.Cell>
										<div mix={[vstack({ gap: 1, align: "start" })]}>
											<Table.RowLink href={editHref}>
												<RecordName text={alert.name} />
											</Table.RowLink>
											{/**
											 * A destination that answered it no longer exists stops receiving
											 * deliveries, so the row says why until the channel is saved again.
											 */}
											{alert.broken_at !== null && (
												<>
													<Badge {...badgeVariant("down")}>
														{intl.t("page.alerts.table.broken.label")}
													</Badge>
													<p
														mix={[
															m(0),
															raw({
																inlineSize: "max-content",
																maxInlineSize: "32ch",
																[NARROW_TABLE]: { inlineSize: "auto", maxInlineSize: "none" },
															}),

															fontSize("0.8125rem"),
															fg("neutral.muted"),
															whiteSpace("normal"),
															overflowWrap("anywhere"),
														]}
													>
														{intl.t("page.alerts.table.broken.description", {
															reason: alert.broken_reason ?? "",
														})}
													</p>
												</>
											)}
										</div>
									</Table.Cell>
									<Table.Cell mix={[wideOnly()]}>
										<ClippedText text={scopeLabel(alert)} />
									</Table.Cell>
									<Table.Cell mix={[hugWhenNarrow()]}>
										{intl.t(`page.alerts.table.types.${alert.config.strategy}`)}
									</Table.Cell>
									<Table.StatusCell
										mix={[wideOnly()]}
										color={alert.notify_on_recovery ? "success" : "neutral"}
									>
										{alert.notify_on_recovery
											? intl.t("page.alerts.table.notifyOnRecovery.enabled")
											: intl.t("page.alerts.table.notifyOnRecovery.disabled")}
									</Table.StatusCell>
									<Table.Cell numeric mix={[wideOnly()]}>
										{cooldownLabel(alert.cooldown_minutes)}
									</Table.Cell>
									<Table.Actions>
										<LinkButton href={editHref} size="sm" variant="ghost" color="neutral">
											{intl.t("page.alerts.table.actions.edit")}
										</LinkButton>
									</Table.Actions>
								</Table.Row>
							);
						})}
					</Table.Body>
				</Table>
			</Table.Container>
		);
	};
}
