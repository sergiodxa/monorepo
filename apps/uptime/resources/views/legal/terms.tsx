/**
 * The Terms of Service: accounts, acceptable use, billing, data retention, availability,
 * liability and termination, as one article at reading measure with its revision on top.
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

/** The revision the page's "last updated" line states, kept date-only in the article node. */
export const TERMS_UPDATED = "2026-02-11";

/** The same revision as an instant, so the visible time carries a timezone. */
const TERMS_UPDATED_AT = new Date(`${TERMS_UPDATED}T00:00:00.000Z`);

/** Renders the article; every sentence comes from the reader's own language. */
export default function TermsView(handle: Handle<{ t: Translate }>) {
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
								href={routes.legal.terms.href()}
								mix={[mf("u-url", "u-uid"), fg("neutral.muted"), textDecoration("none")]}
							>
								<MicroTime property="dt-updated" value={TERMS_UPDATED_AT}>
									{t("legal.terms.lastUpdated")}
								</MicroTime>
							</a>
							{" · "}
							<SiteOwnerCard property="p-author" />
						</p>

						<h1 mix={[mf("p-name")]}>{t("legal.terms.title")}</h1>

						<h2>{t("legal.terms.sections.introduction.title")}</h2>
						<p>{t("legal.terms.sections.introduction.body")}</p>

						<h2>{t("legal.terms.sections.serviceDescription.title")}</h2>
						<p>{t("legal.terms.sections.serviceDescription.body")}</p>

						<h2>{t("legal.terms.sections.accountTerms.title")}</h2>
						<ul>
							<li>{t("legal.terms.sections.accountTerms.first")}</li>
							<li>{t("legal.terms.sections.accountTerms.second")}</li>
							<li>{t("legal.terms.sections.accountTerms.third")}</li>
							<li>{t("legal.terms.sections.accountTerms.fourth")}</li>
						</ul>

						<h2>{t("legal.terms.sections.acceptableUse.title")}</h2>
						<p>{t("legal.terms.sections.acceptableUse.intro")}</p>
						<ul>
							<li>{t("legal.terms.sections.acceptableUse.first")}</li>
							<li>{t("legal.terms.sections.acceptableUse.second")}</li>
							<li>{t("legal.terms.sections.acceptableUse.third")}</li>
							<li>{t("legal.terms.sections.acceptableUse.fourth")}</li>
							<li>{t("legal.terms.sections.acceptableUse.fifth")}</li>
							<li>{t("legal.terms.sections.acceptableUse.sixth")}</li>
							<li>{t("legal.terms.sections.acceptableUse.seventh")}</li>
						</ul>

						<h2>{t("legal.terms.sections.paymentTerms.title")}</h2>
						<ul>
							<li>{t("legal.terms.sections.paymentTerms.first")}</li>
							<li>{t("legal.terms.sections.paymentTerms.second")}</li>
							<li>{t("legal.terms.sections.paymentTerms.third")}</li>
							<li>{t("legal.terms.sections.paymentTerms.fourth")}</li>
						</ul>

						<h2>{t("legal.terms.sections.dataAndPrivacy.title")}</h2>
						<ul>
							<li>
								{t("legal.terms.sections.dataAndPrivacy.firstPrefix")}
								<a href={routes.legal.privacy.href()} data-rmx-prefetch="intent">
									{t("legal.terms.sections.dataAndPrivacy.firstLinkText")}
								</a>
								{t("legal.terms.sections.dataAndPrivacy.firstSuffix")}
							</li>
							<li>{t("legal.terms.sections.dataAndPrivacy.second")}</li>
							<li>{t("legal.terms.sections.dataAndPrivacy.third")}</li>
						</ul>

						<h2>{t("legal.terms.sections.serviceAvailability.title")}</h2>
						<ul>
							<li>{t("legal.terms.sections.serviceAvailability.first")}</li>
							<li>{t("legal.terms.sections.serviceAvailability.second")}</li>
							<li>{t("legal.terms.sections.serviceAvailability.third")}</li>
						</ul>

						<h2>{t("legal.terms.sections.limitationOfLiability.title")}</h2>
						<ul>
							<li>{t("legal.terms.sections.limitationOfLiability.first")}</li>
							<li>{t("legal.terms.sections.limitationOfLiability.second")}</li>
							<li>{t("legal.terms.sections.limitationOfLiability.third")}</li>
							<li>{t("legal.terms.sections.limitationOfLiability.fourth")}</li>
						</ul>

						<h2>{t("legal.terms.sections.termination.title")}</h2>
						<ul>
							<li>{t("legal.terms.sections.termination.first")}</li>
							<li>{t("legal.terms.sections.termination.second")}</li>
							<li>{t("legal.terms.sections.termination.third")}</li>
						</ul>

						<h2>{t("legal.terms.sections.changesToTerms.title")}</h2>
						<p>{t("legal.terms.sections.changesToTerms.body")}</p>

						<h2>{t("legal.terms.sections.contact.title")}</h2>
						<p>
							{t("legal.terms.sections.contact.prefix")}
							<a href={`mailto:${t("legal.terms.sections.contact.email")}`}>
								{t("legal.terms.sections.contact.email")}
							</a>
							.
						</p>
					</Typeset>
				</div>
			</article>
		);
	};
}
