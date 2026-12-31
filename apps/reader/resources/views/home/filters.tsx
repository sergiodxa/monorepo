/**
 * What filters do for a busy subscription, beside one at work on a queue.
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
import { FiltersScene } from "~/resources/components/marketing/scenes";
import routes from "~/routes/web";

export namespace Filters {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
	}
}

/** Renders the argument beside the filters scene. */
export default function Filters(handle: Handle<Filters.Props>) {
	return () => {
		let { intl, t } = handle.props;

		return (
			<FeatureBand layout="split" lean="media">
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.filters.eyebrow")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.filters.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							<Trans
								intl={intl}
								i18nKey="landing.filters.description"
								components={{ strong: <strong>{""}</strong> }}
							/>
						</LandingHeader.Description>
					</LandingHeader>
					<Checks
						items={[
							t("landing.filters.checks.actions"),
							t("landing.filters.checks.preview"),
							t("landing.filters.checks.forward"),
						]}
					/>
					<MoreLink
						href={routes.marketing.feature.href({ slug: "filters" })}
						label={t("landing.filters.more")}
					/>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<FiltersScene t={t} framed={false} />
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
