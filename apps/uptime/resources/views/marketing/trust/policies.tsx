/**
 * What counts as an incident and what is stored, in full sentences. It is one `<article>`, the only
 * part of the page the checks on guarantee claims read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { is, maxIs, mi } from "@sdxc/u/size";
import { Typeset } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import { LandingSection } from "@sdxc/ui/landing";

import routes from "~/routes/web";

namespace TrustPolicies {
	export interface Props {
		t: Translate;
	}
}

/** Renders the policies at reading width. */
export default function TrustPolicies(handle: Handle<TrustPolicies.Props>) {
	return () => {
		let { t } = handle.props;

		return (
			<LandingSection mix={[viewReveal()]}>
				<article mix={[is("full"), mi("auto"), maxIs("720px")]}>
					<Typeset preset="reading">
						<h2>{t("trust.sections.incidents.title")}</h2>
						<p>{t("trust.sections.incidents.classification")}</p>
						<p>
							<strong>{t("trust.sections.incidents.noConfirmation")}</strong>
						</p>
						<p>{t("trust.sections.incidents.falsePositivesIntro")}</p>
						<ul>
							<li>
								<strong>{t("trust.sections.incidents.infraFault.label")}</strong>{" "}
								{t("trust.sections.incidents.infraFault.body")}
							</li>
							<li>
								<strong>{t("trust.sections.incidents.yourThresholds.label")}</strong>{" "}
								{t("trust.sections.incidents.yourThresholds.body")}
							</li>
							<li>
								<strong>{t("trust.sections.incidents.cooldown.label")}</strong>{" "}
								{t("trust.sections.incidents.cooldown.body")}
							</li>
							<li>
								<strong>{t("trust.sections.incidents.recovery.label")}</strong>{" "}
								{t("trust.sections.incidents.recovery.body")}
							</li>
							<li>
								<strong>{t("trust.sections.incidents.maintenance.label")}</strong>{" "}
								{t("trust.sections.incidents.maintenance.body")}
							</li>
							<li>
								<strong>{t("trust.sections.incidents.accounting.label")}</strong>{" "}
								{t("trust.sections.incidents.accounting.body")}
							</li>
						</ul>

						<h2>{t("trust.sections.storage.title")}</h2>
						<p>
							<strong>{t("trust.sections.storage.noBodies")}</strong>
						</p>
						<p>{t("trust.sections.storage.contentChecks")}</p>
						<p>{t("trust.sections.storage.storedIntro")}</p>
						<ul>
							<li>
								<strong>{t("trust.sections.storage.httpResults.label")}</strong>{" "}
								{t("trust.sections.storage.httpResults.body")}
							</li>
							<li>
								<strong>{t("trust.sections.storage.dailyStats.label")}</strong>{" "}
								{t("trust.sections.storage.dailyStats.body")}
							</li>
							<li>
								<strong>{t("trust.sections.storage.otherResults.label")}</strong>{" "}
								{t("trust.sections.storage.otherResults.body")}
							</li>
							<li>
								<strong>{t("trust.sections.storage.alertHistory.label")}</strong>{" "}
								{t("trust.sections.storage.alertHistory.body")}
							</li>
							<li>
								<strong>{t("trust.sections.storage.cronPings.label")}</strong>{" "}
								{t("trust.sections.storage.cronPings.body")}
							</li>
						</ul>

						<h2>{t("trust.sections.customerData.title")}</h2>
						<p>
							{t("trust.sections.customerData.bodyPrefix")}
							<a href={routes.legal.privacy.href()} data-rmx-prefetch="intent">
								{t("trust.sections.customerData.privacyLinkText")}
							</a>
							{t("trust.sections.customerData.bodySuffix")}
						</p>

						<h2>{t("trust.sections.ourIncidents.title")}</h2>
						<p>{t("trust.sections.ourIncidents.retries")}</p>
						<p>{t("trust.sections.ourIncidents.gaps")}</p>
						<p>
							<strong>{t("trust.sections.ourIncidents.missedAlerts")}</strong>
						</p>
						<p>
							{t("trust.sections.ourIncidents.noSlaPrefix")}
							<a href={routes.legal.terms.href()} data-rmx-prefetch="intent">
								{t("trust.sections.ourIncidents.termsLinkText")}
							</a>
							{t("trust.sections.ourIncidents.noSlaSuffix")}
						</p>
					</Typeset>
				</article>
			</LandingSection>
		);
	};
}
