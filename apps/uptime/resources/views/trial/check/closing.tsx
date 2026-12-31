/**
 * The trial's closing invitation to the paid product, naming what it costs a month.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";

import { BASE_PRICE_USD } from "~/config/pricing";
import routes from "~/routes/web";

namespace TrialClosing {
	export interface Props {
		t: Translate;
		locale: string;
	}
}

/** Renders the way to the app and to the pricing. */
export default function TrialClosing(handle: Handle<TrialClosing.Props>) {
	return () => {
		let { locale, t } = handle.props;
		/**
		 * The subscription price, formatted for the request's locale and interpolated rather
		 * than written into six translations, so `~/config/pricing` stays the only place the
		 * product's price is stated.
		 */
		let price = BASE_PRICE_USD.toLocaleString(locale, {
			style: "currency",
			currency: "USD",
			minimumFractionDigits: 0,
			maximumFractionDigits: 2,
		});

		return (
			<ClosingCta tone="brand" inset>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t("page.trial.cta.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("page.trial.cta.title", { price })}</LandingHeader.Title>
					<LandingHeader.Description>{t("page.trial.cta.description")}</LandingHeader.Description>
					<LandingHeader.Actions>
						<LinkButton href={routes.app.index.href()} color="neutral" size="lg">
							{t("page.trial.cta.action")}
							<ArrowRightIcon size={18} strokeWidth={1.5} aria-hidden="true" />
						</LinkButton>
						<LinkButton
							href={`${routes.home.href()}#pricing`}
							color="neutral"
							variant="ghost"
							size="lg"
						>
							{t("page.trial.cta.pricing")}
						</LinkButton>
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
		);
	};
}
