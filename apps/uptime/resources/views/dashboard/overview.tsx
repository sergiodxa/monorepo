/**
 * What the dashboard holds: the usage and uptime figures, a count per monitor type, and the table of
 * one type at a time. Every part is a frame, so each one arrives as soon as it is ready and the page
 * shows its placeholder until then.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { flex, flexCol, gap } from "@sdxc/u/layout";
import { Skeleton, StatCard, Table } from "@sdxc/ui/app";
import { Frame } from "remix/component";

import type { DashboardTab } from "~/resources/views/dashboard/panel";

import { panelSrc } from "~/resources/views/dashboard/panel";
import routes from "~/routes/web";

/** The monitor types counted in the second row of cards, in the order they read. */
const COUNT_RESOURCES = ["http", "dns", "tcp", "flow", "cron-jobs"] as const;

export namespace DashboardOverview {
	export interface Props {
		/** The monitor type the table opens on. */
		tab: DashboardTab;
		/** Seconds between the table's automatic reloads, 0 when off. */
		refresh: number;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the placeholders of every part, in the places the parts load into. */
export default function DashboardOverview(handle: Handle<DashboardOverview.Props>) {
	return () => {
		let { tab, refresh, team, intl } = handle.props;

		return (
			<div mix={[flex(), flexCol(), gap("24px")]}>
				<StatCard.Group columns={3} aria-label={intl.t("page.dashboard.groups.summary")}>
					<Frame
						name="dashboard-card-usage"
						src={routes.app.team.dashboard.cards.usage.href({ team: team.slug })}
						fallback={<StatCard.Skeleton delta={false} />}
					/>
					<Frame
						name="dashboard-card-uptime"
						src={routes.app.team.dashboard.cards.uptime.href({ team: team.slug })}
						fallback={<StatCard.Skeleton delta={false} />}
					/>
					<Frame
						name="dashboard-card-slowest-endpoint"
						src={routes.app.team.dashboard.cards.slowestEndpoint.href({
							team: team.slug,
						})}
						fallback={<StatCard.Skeleton delta={false} />}
					/>
				</StatCard.Group>

				<StatCard.Group
					columns={COUNT_RESOURCES.length}
					aria-label={intl.t("page.dashboard.groups.counts")}
				>
					{COUNT_RESOURCES.map((resource) => (
						<Frame
							key={resource}
							name={`dashboard-card-count-${resource}`}
							src={routes.app.team.dashboard.cards.count.href({
								team: team.slug,
								resource,
							})}
							fallback={<StatCard.Skeleton delta={false} />}
						/>
					))}
				</StatCard.Group>

				<div>
					<Frame
						name="dashboard-panel"
						src={panelSrc(team.slug, tab, refresh)}
						fallback={
							<Table.Container>
								<Table>
									<Skeleton.Table rows={5} columns={5} label={intl.t("page.dashboard.loading")} />
								</Table>
							</Table.Container>
						}
					/>
				</div>
			</div>
		);
	};
}
