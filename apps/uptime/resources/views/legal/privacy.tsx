/**
 * The Privacy Policy: what is collected, why, for how long, who else sees it and which rights a
 * person has, as one article at reading measure with its revision on top.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { MicroTime, mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { m, maxIs, pbe, pbs, pi } from "@sdxc/u/size";
import { fontSize, textDecoration } from "@sdxc/u/typography";
import { Typeset } from "@sdxc/ui";

import SiteOwnerCard from "~/resources/components/site-owner-card";
import routes from "~/routes/web";

/**
 * Cloudflare's own addendum covering what Turnstile collects. Cloudflare requires the
 * bot-protection section below to reference it, and the same document serves every
 * locale, so the URL is a constant rather than a translatable string.
 */
const TURNSTILE_PRIVACY_ADDENDUM = "https://www.cloudflare.com/en-gb/turnstile-privacy-policy/";

/** The revision the page's "last updated" line states, kept date-only in the article node. */
export const PRIVACY_UPDATED = "2026-08-02";

/** The same revision as an instant, so the visible time carries a timezone. */
const PRIVACY_UPDATED_AT = new Date(`${PRIVACY_UPDATED}T00:00:00.000Z`);

/** Renders the article; every sentence comes from the reader's own language. */
export default function PrivacyView(handle: Handle<{ t: Translate }>) {
	return () => {
		let { t } = handle.props;

		return (
			<article
				mix={[mf("h-entry"), maxIs("720px"), m(0, "auto"), pbs("48px"), pi("24px"), pbe("80px")]}
			>
				<div mix={[mf("e-content")]}>
					<Typeset preset="reading">
						<p mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>
							<a
								href={routes.legal.privacy.href()}
								mix={[mf("u-url", "u-uid"), fg("neutral.muted"), textDecoration("none")]}
							>
								<MicroTime property="dt-updated" value={PRIVACY_UPDATED_AT}>
									{t("legal.privacy.lastUpdated")}
								</MicroTime>
							</a>
							{" · "}
							<SiteOwnerCard property="p-author" />
						</p>

						<h1 mix={[mf("p-name")]}>{t("legal.privacy.title")}</h1>

						<h2>{t("legal.privacy.sections.introduction.title")}</h2>
						<p>{t("legal.privacy.sections.introduction.first")}</p>
						<p>{t("legal.privacy.sections.introduction.second")}</p>

						<h2>{t("legal.privacy.sections.dataCollected.title")}</h2>

						<h3>{t("legal.privacy.sections.dataCollected.accountData.title")}</h3>
						<p>{t("legal.privacy.sections.dataCollected.accountData.body")}</p>

						<h3>{t("legal.privacy.sections.dataCollected.monitoringData.title")}</h3>
						<p>{t("legal.privacy.sections.dataCollected.monitoringData.body")}</p>

						<h3>{t("legal.privacy.sections.dataCollected.cronJobData.title")}</h3>
						<p>{t("legal.privacy.sections.dataCollected.cronJobData.intro")}</p>
						<ul>
							<li>{t("legal.privacy.sections.dataCollected.cronJobData.first")}</li>
							<li>{t("legal.privacy.sections.dataCollected.cronJobData.second")}</li>
							<li>{t("legal.privacy.sections.dataCollected.cronJobData.third")}</li>
							<li>{t("legal.privacy.sections.dataCollected.cronJobData.fourth")}</li>
						</ul>
						<p>{t("legal.privacy.sections.dataCollected.cronJobData.outro")}</p>

						<h3>{t("legal.privacy.sections.dataCollected.usageData.title")}</h3>
						<p>{t("legal.privacy.sections.dataCollected.usageData.body")}</p>

						<h3>{t("legal.privacy.sections.dataCollected.paymentData.title")}</h3>
						<p>{t("legal.privacy.sections.dataCollected.paymentData.body")}</p>

						<h2>{t("legal.privacy.sections.dataUsage.title")}</h2>
						<ul>
							<li>
								<strong>{t("legal.privacy.sections.dataUsage.first.label")}</strong>{" "}
								{t("legal.privacy.sections.dataUsage.first.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.dataUsage.second.label")}</strong>{" "}
								{t("legal.privacy.sections.dataUsage.second.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.dataUsage.third.label")}</strong>{" "}
								{t("legal.privacy.sections.dataUsage.third.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.dataUsage.fourth.label")}</strong>{" "}
								{t("legal.privacy.sections.dataUsage.fourth.body")}
							</li>
						</ul>

						<h2>{t("legal.privacy.sections.dataSharing.title")}</h2>
						<p>
							<strong>{t("legal.privacy.sections.dataSharing.noSell")}</strong>
						</p>
						<p>{t("legal.privacy.sections.dataSharing.intro")}</p>
						<ul>
							<li>
								<strong>{t("legal.privacy.sections.dataSharing.first.label")}</strong>{" "}
								{t("legal.privacy.sections.dataSharing.first.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.dataSharing.second.label")}</strong>{" "}
								{t("legal.privacy.sections.dataSharing.second.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.dataSharing.third.label")}</strong>{" "}
								{t("legal.privacy.sections.dataSharing.third.body")}
							</li>
						</ul>
						<p>{t("legal.privacy.sections.dataSharing.outro")}</p>

						<h2>{t("legal.privacy.sections.dataRetention.title")}</h2>
						<ul>
							<li>
								<strong>{t("legal.privacy.sections.dataRetention.first.label")}</strong>{" "}
								{t("legal.privacy.sections.dataRetention.first.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.dataRetention.second.label")}</strong>{" "}
								{t("legal.privacy.sections.dataRetention.second.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.dataRetention.third.label")}</strong>{" "}
								{t("legal.privacy.sections.dataRetention.third.body")}
							</li>
						</ul>

						<h2>{t("legal.privacy.sections.rights.title")}</h2>
						<p>{t("legal.privacy.sections.rights.intro")}</p>
						<ul>
							<li>
								<strong>{t("legal.privacy.sections.rights.first.label")}</strong>{" "}
								{t("legal.privacy.sections.rights.first.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.rights.second.label")}</strong>{" "}
								{t("legal.privacy.sections.rights.second.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.rights.third.label")}</strong>{" "}
								{t("legal.privacy.sections.rights.third.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.rights.fourth.label")}</strong>{" "}
								{t("legal.privacy.sections.rights.fourth.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.rights.fifth.label")}</strong>{" "}
								{t("legal.privacy.sections.rights.fifth.body")}
							</li>
						</ul>
						<p>{t("legal.privacy.sections.rights.outro")}</p>

						<h2>{t("legal.privacy.sections.security.title")}</h2>
						<p>{t("legal.privacy.sections.security.intro")}</p>
						<ul>
							<li>
								<strong>{t("legal.privacy.sections.security.first.label")}</strong>{" "}
								{t("legal.privacy.sections.security.first.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.security.second.label")}</strong>{" "}
								{t("legal.privacy.sections.security.second.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.security.third.label")}</strong>{" "}
								{t("legal.privacy.sections.security.third.body")}
							</li>
							<li>
								<strong>{t("legal.privacy.sections.security.fourth.label")}</strong>{" "}
								{t("legal.privacy.sections.security.fourth.body")}
							</li>
						</ul>

						<h2>{t("legal.privacy.sections.cookies.title")}</h2>
						<p>{t("legal.privacy.sections.cookies.intro")}</p>
						<ul>
							<li>
								<strong>{t("legal.privacy.sections.cookies.first.label")}</strong>{" "}
								{t("legal.privacy.sections.cookies.first.body")}
							</li>
						</ul>
						<p>{t("legal.privacy.sections.cookies.outro")}</p>

						<h2>{t("legal.privacy.sections.turnstile.title")}</h2>
						<p>{t("legal.privacy.sections.turnstile.first")}</p>
						<p>{t("legal.privacy.sections.turnstile.second")}</p>
						<p>{t("legal.privacy.sections.turnstile.third")}</p>
						<p>
							{t("legal.privacy.sections.turnstile.referencePrefix")}
							<a href={TURNSTILE_PRIVACY_ADDENDUM} target="_blank" rel="noreferrer">
								{t("legal.privacy.sections.turnstile.referenceLinkText")}
							</a>
							{t("legal.privacy.sections.turnstile.referenceSuffix")}
						</p>

						<h2>{t("legal.privacy.sections.childrensPrivacy.title")}</h2>
						<p>{t("legal.privacy.sections.childrensPrivacy.body")}</p>

						<h2>{t("legal.privacy.sections.internationalTransfers.title")}</h2>
						<p>{t("legal.privacy.sections.internationalTransfers.first")}</p>
						<p>{t("legal.privacy.sections.internationalTransfers.second")}</p>

						<h2>{t("legal.privacy.sections.changesToPolicy.title")}</h2>
						<p>{t("legal.privacy.sections.changesToPolicy.first")}</p>
						<p>{t("legal.privacy.sections.changesToPolicy.second")}</p>

						<h2>{t("legal.privacy.sections.contact.title")}</h2>
						<p>{t("legal.privacy.sections.contact.body")}</p>
						<p>
							<a href={`mailto:${t("legal.privacy.sections.contact.email")}`}>
								{t("legal.privacy.sections.contact.email")}
							</a>
						</p>
					</Typeset>
				</div>
			</article>
		);
	};
}
