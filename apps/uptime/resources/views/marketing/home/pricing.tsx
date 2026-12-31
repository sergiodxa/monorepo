/**
 * The home page's price, as a bill a visitor works out for their own monitors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { PricingEstimate } from "~/app/services/pricing-estimate";
import type { PricingCopyValues } from "~/resources/views/marketing/pricing-estimate";

import PricingEstimateView from "~/resources/views/marketing/pricing-estimate";

namespace HomePricing {
	export interface Props {
		/** The bill for the monitors named in the page's address. */
		estimate: PricingEstimate;
		t: Translate;
		/** The pricing model's figures the copy quotes. */
		values: PricingCopyValues;
	}
}

/** Renders the heading over the estimate, anchored at `#pricing`. */
export default function HomePricing(handle: Handle<HomePricing.Props>) {
	return () => {
		let { estimate, t, values } = handle.props;

		return (
			<LandingSection id="pricing" mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.pricing.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.pricing.title")}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.pricing.description")}</LandingHeader.Description>
				</LandingHeader>
				<PricingEstimateView estimate={estimate} t={t} values={values} action="#pricing" />
			</LandingSection>
		);
	};
}
