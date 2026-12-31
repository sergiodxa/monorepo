/**
 * The home page's content, product-led: the dashboard in the hero, real product figures, a free
 * check, the features, the API and MCP surface, flows, pricing with a live estimate, the
 * questions people ask, and a closing call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate, I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { HoneypotFields } from "@sdxc/honeypot/ui";

import type { PricingEstimate } from "~/app/services/pricing-estimate";
import type { PricingCopyValues } from "~/resources/views/marketing/pricing-estimate";

import {
	BASE_PRICE_USD,
	INCLUDED_PINGS,
	PINGS_PER_BLOCK,
	PRICE_PER_BLOCK_USD,
	PRICE_PER_FLOW_RUN_USD,
} from "~/config/pricing";
import ClosingBand from "~/resources/components/marketing/closing-band";
import FigureBand from "~/resources/components/marketing/figure-band";
import QuestionsBand from "~/resources/components/marketing/questions-band";
import HomeAgents from "~/resources/views/marketing/home/agents";
import HomeBenefits from "~/resources/views/marketing/home/benefits";
import HomeCapabilities from "~/resources/views/marketing/home/capabilities";
import HomeFeatures from "~/resources/views/marketing/home/features";
import HomeFlows from "~/resources/views/marketing/home/flows";
import HomeHero from "~/resources/views/marketing/home/hero";
import HomePricing from "~/resources/views/marketing/home/pricing";
import HomeTry from "~/resources/views/marketing/home/try";
import HomeUseCases from "~/resources/views/marketing/home/use-cases";

/** Formats a USD amount in `locale`, dropping the cents on whole amounts. */
function formatMoney(locale: string, amount: number): string {
	return amount.toLocaleString(locale, {
		style: "currency",
		currency: "USD",
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	});
}

/** Formats a whole count (a ping allowance) in `locale`. */
function formatCount(locale: string, value: number): string {
	return value.toLocaleString(locale, { maximumFractionDigits: 0 });
}

/**
 * The pricing model's own figures, formatted for the request's locale, for the copy
 * that quotes them. Interpolating these into the copy keeps `config/pricing.ts` the
 * only place a price is stated.
 */
export function pricingCopyValues(locale: string): PricingCopyValues {
	return {
		price: formatMoney(locale, BASE_PRICE_USD),
		included: formatCount(locale, INCLUDED_PINGS),
		blockPrice: formatMoney(locale, PRICE_PER_BLOCK_USD),
		blockSize: formatCount(locale, PINGS_PER_BLOCK),
		flowRunPrice: formatMoney(locale, PRICE_PER_FLOW_RUN_USD * 1000),
	};
}

/** FAQ entries; the billing answers interpolate {@link pricingCopyValues}. */
export function homeFaqs(t: Translate, values: PricingCopyValues) {
	return (
		[
			"first",
			"second",
			"third",
			"fourth",
			"fifth",
			"sixth",
			"seventh",
			"eighth",
			"ninth",
			"tenth",
			"eleventh",
			"twelfth",
			"thirteenth",
			"fourteenth",
			"fifteenth",
			"sixteenth",
			"seventeenth",
			"eighteenth",
			"nineteenth",
			"twentieth",
			"twentyFirst",
		] as const
	).map((key) => ({
		question: t(`landing.faq.list.${key}.q`),
		answer: t(`landing.faq.list.${key}.a`, values),
	}));
}

namespace HomeView {
	export interface Props {
		isSignedIn: boolean;
		intl: I18n;
		locale: string;
		/** The facts of the stat strip, each read by the caller from the code that enforces it. */
		figures: Array<{ value: string; label: string }>;
		/** The bill for the monitors named in the page's address. */
		estimate: PricingEstimate;
		/** The free check's honeypot fields, issued per request. */
		honeypot: HoneypotFields.Props;
		/** The free check's challenge, or `null` for a deployment that asks for none. */
		turnstileSiteKey: string | null;
	}
}

/** Renders the page's bands; every price in them comes from `config/pricing.ts`. */
export default function HomeView(handle: Handle<HomeView.Props>) {
	return () => {
		let { estimate, figures, honeypot, intl, isSignedIn, locale, turnstileSiteKey } = handle.props;
		let { t } = intl;
		let values = pricingCopyValues(locale);

		return (
			<>
				{" "}
				<HomeHero isSignedIn={isSignedIn} intl={intl} />
				<FigureBand figures={figures} />
				<HomeTry honeypot={honeypot} turnstileSiteKey={turnstileSiteKey} t={t} />
				<HomeBenefits t={t} values={values} />
				<HomeFeatures t={t} />
				<HomeAgents t={t} />
				<HomeFlows t={t} />
				<HomeCapabilities t={t} />
				<HomeUseCases t={t} />
				<HomePricing estimate={estimate} t={t} values={values} />
				<QuestionsBand
					badge={t("landing.faq.badge")}
					title={t("landing.faq.title")}
					description={t("landing.faq.description")}
					items={homeFaqs(t, values)}
					tone="tinted"
				/>
				<ClosingBand
					id="start"
					isSignedIn={isSignedIn}
					title={t("landing.marketingPage.finalCtaTitle")}
					description={t("landing.finalCta.body")}
					startLabel={t("landing.header.nav.cta.out")}
					dashboardLabel={t("landing.header.nav.cta.in")}
				/>
			</>
		);
	};
}
