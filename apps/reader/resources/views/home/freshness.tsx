/**
 * How the app keeps up with a feed: each one checked as often as it publishes, drawn as a
 * diagram beside what that means for the reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { FeatureBand, LandingHeader } from "@sdxc/ui/landing";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { Checks, MoreLink } from "~/resources/components/marketing/bands";
import RefreshDiagram from "~/resources/components/marketing/refresh-diagram";
import routes from "~/routes/web";

export namespace Freshness {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
	}
}

/** Renders the argument beside the refresh diagram. */
export default function Freshness(handle: Handle<Freshness.Props>) {
	return () => {
		let { intl, t } = handle.props;

		return (
			<FeatureBand id="how" layout="split" lean="media">
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.freshness.eyebrow")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.freshness.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							<Trans
								intl={intl}
								i18nKey="landing.freshness.description"
								components={{ strong: <strong>{""}</strong> }}
							/>
						</LandingHeader.Description>
					</LandingHeader>
					<Checks
						items={[
							t("landing.freshness.checks.rate"),
							t("landing.freshness.checks.push"),
							t("landing.freshness.checks.history"),
						]}
					/>
					<MoreLink
						href={routes.marketing.feature.href({ slug: "freshness" })}
						label={t("landing.freshness.more")}
					/>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<RefreshDiagram t={t} />
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
