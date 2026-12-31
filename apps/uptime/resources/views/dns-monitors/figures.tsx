/**
 * What a DNS monitor's latest sweeps add up to. A success rate with no sweep behind it reads as a dash,
 * apart from one where every sweep failed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { StatCard } from "@sdxc/ui/app";

import type { SelectDnsMonitorResult } from "~/database/schema";

export namespace DnsMonitorFigures {
	export interface Props {
		/** The latest sweeps, in any order. */
		results: SelectDnsMonitorResult[];
		intl: I18n;
	}
}

/** Renders the success rate beside how many sweeps it counts. */
export default function DnsMonitorFigures(handle: Handle<DnsMonitorFigures.Props>) {
	return () => {
		let { results, intl } = handle.props;
		let totalChecks = results.length;
		let okChecks = results.filter((result) => result.status === "ok").length;
		let successRate = totalChecks > 0 ? Math.round((okChecks / totalChecks) * 100) : null;

		return (
			<StatCard.Group columns={2}>
				<StatCard>
					<StatCard.Label>{intl.t("page.dnsMonitorDetail.stats.successRate.label")}</StatCard.Label>
					<StatCard.Value>{successRate === null ? "—" : `${successRate}%`}</StatCard.Value>
				</StatCard>
				<StatCard>
					<StatCard.Label>{intl.t("page.dnsMonitorDetail.stats.totalChecks.label")}</StatCard.Label>
					<StatCard.Value>{totalChecks}</StatCard.Value>
				</StatCard>
			</StatCard.Group>
		);
	};
}
