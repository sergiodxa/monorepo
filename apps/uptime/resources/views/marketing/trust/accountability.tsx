/**
 * The three facts a reader can check for themselves: who runs the service, where its code is, and
 * its own status page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { ActivityIcon, CodeIcon, UserIcon } from "@sdxc/icons";
import { Typeset } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

/**
 * The person who builds and operates the service, kept as a single external link because
 * the destination is the same in every locale, and the accountability this page claims
 * depends on the name being checkable.
 */
const FOUNDER_URL = "https://sergiodxa.com";

/**
 * Where this app's source lives. The copy calls it "code-available" since the repository
 * carries its own license with conditions: reading the code is open to everyone, and reuse
 * stays governed by that license.
 */
const SOURCE_URL = "https://github.com/sergiodxa/monorepo/tree/main/apps/uptime";

/**
 * This service's own status page, built with the same cron-job monitoring the product
 * sells. It reports only that scheduled internal work checked in on time, and the copy
 * beside it states that scope plainly.
 */
const OWN_STATUS_PAGE_URL = "https://uptime.sergiodxa.com/status/uptime";

namespace TrustAccountability {
	export interface Props {
		t: Translate;
	}
}

/** Renders a card per fact, each with the link that proves it. */
export default function TrustAccountability(handle: Handle<TrustAccountability.Props>) {
	return () => {
		let { t } = handle.props;

		return (
			<LandingSection mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t("trust.sections.accountability.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("trust.sections.accountability.title")}</LandingHeader.Title>
				</LandingHeader>
				<Feature.Grid columns={3}>
					<Feature>
						<Feature.Icon tone="brand">
							<UserIcon size={24} strokeWidth={1.5} aria-hidden="true" />
						</Feature.Icon>
						<Feature.Title>{t("trust.sections.whoRuns.title")}</Feature.Title>
						<Feature.Description>
							<Typeset preset="chat">
								<p>
									{t("trust.sections.whoRuns.bodyPrefix")}
									<a href={FOUNDER_URL} target="_blank" rel="noreferrer">
										{t("trust.sections.whoRuns.founderName")}
									</a>
									{t("trust.sections.whoRuns.bodySuffix")}
								</p>
								<p>{t("trust.sections.whoRuns.second")}</p>
							</Typeset>
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon tone="brand">
							<CodeIcon size={24} strokeWidth={1.5} aria-hidden="true" />
						</Feature.Icon>
						<Feature.Title>{t("trust.sections.source.title")}</Feature.Title>
						<Feature.Description>
							<Typeset preset="chat">
								<p>
									{t("trust.sections.source.bodyPrefix")}
									<a href={SOURCE_URL} target="_blank" rel="noreferrer">
										{t("trust.sections.source.linkText")}
									</a>
									{t("trust.sections.source.bodySuffix")}
								</p>
								<p>{t("trust.sections.source.caveat")}</p>
							</Typeset>
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon tone="brand">
							<ActivityIcon size={24} strokeWidth={1.5} aria-hidden="true" />
						</Feature.Icon>
						<Feature.Title>{t("trust.sections.ownStatus.title")}</Feature.Title>
						<Feature.Description>
							<Typeset preset="chat">
								<p>
									{t("trust.sections.ownStatus.bodyPrefix")}
									<a href={OWN_STATUS_PAGE_URL} target="_blank" rel="noreferrer">
										{t("trust.sections.ownStatus.linkText")}
									</a>
									{t("trust.sections.ownStatus.bodySuffix")}
								</p>
								<p>{t("trust.sections.ownStatus.scope")}</p>
							</Typeset>
						</Feature.Description>
					</Feature>
				</Feature.Grid>
			</LandingSection>
		);
	};
}
