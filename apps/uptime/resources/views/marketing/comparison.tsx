/**
 * A comparison page's content, drawn from its record in `resources/content/marketing.ts`: the
 * head-to-head table, the reasons to switch, where the other product is better, both bills side
 * by side, and the way to every other comparison.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import type { MarketingContent } from "~/resources/content/marketing";

import ClosingBand from "~/resources/components/marketing/closing-band";
import ComparisonCosts from "~/resources/views/marketing/comparison/costs";
import ComparisonHero from "~/resources/views/marketing/comparison/hero";
import ComparisonHonestTake from "~/resources/views/marketing/comparison/honest-take";
import ComparisonOthers from "~/resources/views/marketing/comparison/others";
import ComparisonPerfectFor from "~/resources/views/marketing/comparison/perfect-for";
import ComparisonQuestions from "~/resources/views/marketing/comparison/questions";
import ComparisonReasons from "~/resources/views/marketing/comparison/reasons";
import ComparisonSteps from "~/resources/views/marketing/comparison/steps";
import ComparisonTable from "~/resources/views/marketing/comparison/table";

namespace ComparisonView {
	export interface Props {
		slug: string;
		content: MarketingContent.ComparisonPage;
		isSignedIn: boolean;
		t: Translate;
		locale: string;
	}
}

/** Renders the page; a record without costs or caveats leaves those bands out. */
export default function ComparisonView(handle: Handle<ComparisonView.Props>) {
	return () => {
		let { content, isSignedIn, locale, slug, t } = handle.props;
		let { competitor, faqs, features, honestTake, perfectFor, rows, steps, summary } = content;

		let scenarios = content.pricingScenarios ?? [];

		return (
			<>
				{" "}
				<ComparisonHero slug={slug} content={content} isSignedIn={isSignedIn} t={t} />
				<ComparisonTable competitor={competitor} summary={summary} rows={rows} t={t} />
				<ComparisonReasons features={features} t={t} />
				{honestTake && honestTake.length > 0 ? (
					<ComparisonHonestTake competitor={competitor} caveats={honestTake} t={t} />
				) : null}
				{perfectFor ? <ComparisonPerfectFor perfectFor={perfectFor} /> : null}
				{scenarios.length > 0 ? (
					<ComparisonCosts competitor={competitor} scenarios={scenarios} t={t} locale={locale} />
				) : null}
				<ComparisonSteps slug={slug} steps={steps} t={t} />
				<ComparisonQuestions faqs={faqs} t={t} />
				<ComparisonOthers slug={slug} t={t} />
				<ClosingBand
					id="start"
					isSignedIn={isSignedIn}
					title={t("landing.comparison.finalCtaTitle")}
					description={t("landing.finalCta.body")}
					startLabel={t("landing.header.nav.cta.out")}
					dashboardLabel={t("landing.header.nav.cta.in")}
				/>
			</>
		);
	};
}
