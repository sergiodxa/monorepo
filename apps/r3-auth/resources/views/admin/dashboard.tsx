/**
 * The admin landing page: how many clients and users are registered and how many sessions
 * are live, so the size and liveness of the server is the first thing an administrator
 * sees. The two counts with a list behind them link to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate } from "@sdxc/u/layout";
import { StatCard } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";

import AdminLayout from "~/resources/layouts/admin";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";

namespace DashboardView {
	/** One count with its caption and the sentence explaining what it counts. */
	export interface Stat {
		label: string;
		/** The number, already formatted for the reader's language. */
		value: string;
		description: string;
		/** The list the count is of, when there is one. */
		href?: string;
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		/** The counts, in reading order. */
		stats: Stat[];
	}
}

/** Renders the dashboard's counts, one card per statistic. */
export default function DashboardView(handle: Handle<DashboardView.Props>) {
	return () => {
		let { chrome, assets, stats } = handle.props;

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				<div
					role="group"
					aria-labelledby={PAGE_TITLE_ID}
					mix={[
						grid(),
						gap(4),
						gridTemplate({ columns: "repeat(auto-fit, minmax(min(100%, 13rem), 1fr))" }),
					]}
				>
					{stats.map((stat) => (
						<StatCard
							key={stat.label}
							href={stat.href}
							mix={[
								raw({
									backgroundColor: "var(--ui-surface-raised)",
									"&:is(a):hover": { backgroundColor: "var(--ui-neutral-bg-tint-hover)" },
								}),
							]}
						>
							<StatCard.Label>{stat.label}</StatCard.Label>
							<StatCard.Value>{stat.value}</StatCard.Value>
							<StatCard.Footer>{stat.description}</StatCard.Footer>
						</StatCard>
					))}
				</div>
			</AdminLayout>
		);
	};
}
