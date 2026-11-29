/**
 * The page `/for/:slug` and `/use-cases/:slug` share: the hero over a product mockup, the
 * page's product figures, linked capability cards, an optional spotlight with a product
 * scene, the steps to start, the FAQ and the closing band, all driven by a content record.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { ArrowRightIcon, Icon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { flexWrap, gap, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import {
	AccentText,
	CheckList,
	CheckRow,
	FaqBand,
	Feature,
	FeatureBand,
	LandingHeader,
	LandingHero,
	LandingSection,
	StatStrip,
	StepList,
} from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

import { FREE_TRIAL_DAYS } from "~/config/pricing";
import AuthCta from "~/resources/components/marketing/auth-cta";
import ClosingBand from "~/resources/components/marketing/closing-band";
import FaqAccordion from "~/resources/components/marketing/faq-accordion";
import FlowRunsTicker from "~/resources/components/marketing/flow-runs-ticker";
import ProductMockup from "~/resources/components/marketing/product-mockups";
import {
	AlertsScene,
	MonitorsScene,
	StatusPageScene,
} from "~/resources/components/marketing/product-scenes";
import routes from "~/routes/web";

namespace SolutionPageView {
	export interface Props {
		content: MarketingContent.Page;
		/** Swaps the hero's free-trial link for the signed-in dashboard link. */
		isSignedIn: boolean;
		chrome: Chrome;
		/** The product mockup the hero shows: the area this audience or use case leans on. */
		media: RemixNode;
	}

	/** The translated strings and scenes every solution page renders around its content. */
	export interface Chrome {
		startLabel: string;
		dashboardLabel: string;
		pricingLabel: string;
		/** The free-trial label, with the trial length read from the pricing module. */
		tryLabel: string;
		learnMoreLabel: string;
		everythingBadge: string;
		everythingTitle: string;
		everythingDescription: string;
		howItWorksBadge: string;
		howItWorksTitle: string;
		howItWorksDescription: string;
		faqBadge: string;
		faqTitle: string;
		faqDescription: string;
		finalCtaTitle: string;
		finalCtaBody: string;
		/** Each spotlight scene, already labelled in the request's language. */
		scenes: Record<MarketingContent.SpotlightScene, RemixNode>;
	}
}

/**
 * Resolves every string and scene {@link SolutionPageView} needs, so both controllers share
 * one set of `t()` calls. Scene copy reuses the status page and alert email keys, so a
 * scene reads exactly as the product UI it depicts.
 */
export function buildSolutionPageChrome(t: Translate): SolutionPageView.Chrome {
	let upLabel = t("statusPage.status.operational");

	return {
		startLabel: t("landing.hero.cta.out"),
		dashboardLabel: t("landing.hero.cta.in"),
		pricingLabel: t("landing.hero.cta.pricing"),
		tryLabel: t("landing.hero.cta.try", { days: FREE_TRIAL_DAYS }),
		learnMoreLabel: t("landing.features.learnMore"),
		everythingBadge: t("landing.marketingPage.everythingBadge"),
		everythingTitle: t("landing.marketingPage.everythingTitle"),
		everythingDescription: t("landing.marketingPage.everythingDescription"),
		howItWorksBadge: t("landing.marketingPage.howItWorksBadge"),
		howItWorksTitle: t("landing.marketingPage.howItWorksTitle"),
		howItWorksDescription: t("landing.marketingPage.howItWorksDescription"),
		faqBadge: t("landing.marketingPage.faqBadge"),
		faqTitle: t("landing.marketingPage.faqTitle"),
		faqDescription: t("landing.marketingPage.faqDescription"),
		finalCtaTitle: t("landing.marketingPage.finalCtaTitle"),
		finalCtaBody: t("landing.finalCta.body"),
		scenes: {
			monitors: <MonitorsScene upLabel={upLabel} />,
			alerts: (
				<AlertsScene
					down={t("emails.alert.heading", {
						monitor: "api.example.com",
						status: t("emails.alert.status.down"),
					})}
					recovered={t("emails.alert.heading", {
						monitor: "api.example.com",
						status: t("emails.alert.status.up"),
					})}
					downLabel={t("statusPage.status.down")}
					upLabel={upLabel}
				/>
			),
			"status-page": <StatusPageScene banner={t("statusPage.banner.operational")} />,
			"alert-channels": <ProductMockup area="alerts" t={t} />,
			maintenance: <ProductMockup area="maintenance" t={t} />,
			flow: <FlowRunsTicker t={t} />,
		},
	};
}

/**
 * Renders a solution page. Bands alternate plain and tinted from the hero down, whether or
 * not the page has a spotlight; the capabilities read as an un-carded list, six three
 * across and any other count two across, so no item sits alone on the last row.
 */
export default function SolutionPageView(handle: Handle<SolutionPageView.Props>) {
	return () => {
		let { chrome, content, isSignedIn, media } = handle.props;
		let { spotlight } = content;

		let faqSplitIndex = Math.ceil(content.faqs.length / 2);
		let firstFaqColumn = content.faqs.slice(0, faqSplitIndex);
		let secondFaqColumn = content.faqs.slice(faqSplitIndex);
		let featureColumns: 2 | 3 = content.features.length % 3 === 0 ? 3 : 2;
		let stepsTone: "plain" | "tinted" = spotlight ? "tinted" : "plain";
		let faqTone: "plain" | "tinted" = spotlight ? "plain" : "tinted";

		return (
			<>
				<LandingHero layout="split" tone="tinted" entrance>
					<LandingHero.Header>
						<LandingHeader.Eyebrow variant="pill">{content.badge}</LandingHeader.Eyebrow>
						<LandingHeader.Title>
							{content.title} <AccentText>{content.highlight}</AccentText>
						</LandingHeader.Title>
						<LandingHeader.Description>{content.description}</LandingHeader.Description>
						<LandingHeader.Actions>
							<div mix={[vstack({ gap: 4, align: "start" }), is("full")]}>
								<div mix={[inlineFlex(), flexWrap(), items("center"), gap(3)]}>
									{isSignedIn ? (
										<AuthCta
											isSignedIn
											startLabel={chrome.startLabel}
											dashboardLabel={chrome.dashboardLabel}
											icon={<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />}
										/>
									) : (
										<LinkButton href={routes.trial.check.index.href()} color="brand" size="lg">
											{chrome.tryLabel}
											<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />
										</LinkButton>
									)}
									<LinkButton
										href={`${routes.home.href()}#pricing`}
										prefetch="intent"
										color="neutral"
										variant="outline"
										size="lg"
									>
										{chrome.pricingLabel}
									</LinkButton>
								</div>
								<CheckList orientation="horizontal">
									{content.highlights.map((highlight) => (
										<CheckRow key={highlight}>{highlight}</CheckRow>
									))}
								</CheckList>
							</div>
						</LandingHeader.Actions>
					</LandingHero.Header>
					<LandingHero.Media>{media}</LandingHero.Media>
				</LandingHero>

				{content.trustIndicators ? (
					<LandingSection spacing="compact" mix={[viewReveal()]}>
						<StatStrip size="display" variant="gap" align="center">
							{content.trustIndicators.map((indicator) => (
								<StatStrip.Item key={indicator.label}>
									<StatStrip.Figure>
										{indicator.valueLabel ? (
											<>
												<span aria-hidden="true">{indicator.value}</span>
												<span mix={[visuallyHidden()]}>{indicator.valueLabel}</span>
											</>
										) : (
											indicator.value
										)}
									</StatStrip.Figure>
									<StatStrip.Label>{indicator.label}</StatStrip.Label>
								</StatStrip.Item>
							))}
						</StatStrip>
					</LandingSection>
				) : null}

				<LandingSection id="capabilities" tone="tinted" mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{chrome.everythingBadge}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{chrome.everythingTitle}</LandingHeader.Title>
						<LandingHeader.Description>{chrome.everythingDescription}</LandingHeader.Description>
					</LandingHeader>
					<Feature.Grid variant="list" columns={featureColumns}>
						{content.features.map((feature) => (
							<Feature key={feature.title} href={feature.href}>
								{feature.icon ? (
									<Feature.Icon>
										<Icon name={feature.icon} size={20} strokeWidth={1.5} aria-hidden="true" />
									</Feature.Icon>
								) : null}
								<Feature.Title>{feature.title}</Feature.Title>
								<Feature.Description>{feature.description}</Feature.Description>
								{feature.href ? (
									<Feature.Action>
										<Feature.Link href={feature.href} data-rmx-prefetch="intent">
											{chrome.learnMoreLabel}
										</Feature.Link>
									</Feature.Action>
								) : null}
							</Feature>
						))}
					</Feature.Grid>
				</LandingSection>

				{spotlight ? (
					<FeatureBand id="spotlight" layout="split" lean="media" mix={[viewReveal()]}>
						<FeatureBand.Copy>
							<LandingHeader>
								<LandingHeader.Eyebrow>{spotlight.eyebrow}</LandingHeader.Eyebrow>
								<LandingHeader.Title>{spotlight.title}</LandingHeader.Title>
								<LandingHeader.Description>{spotlight.description}</LandingHeader.Description>
							</LandingHeader>
							<div mix={[vstack({ gap: 6, align: "start" })]}>
								<CheckList>
									{spotlight.points.map((point) => (
										<CheckRow key={point}>{point}</CheckRow>
									))}
								</CheckList>
								<LinkButton
									href={spotlight.href}
									prefetch="intent"
									color="neutral"
									variant="outline"
								>
									{spotlight.linkLabel}
									<ArrowRightIcon size={16} strokeWidth={1.5} aria-hidden="true" />
								</LinkButton>
							</div>
						</FeatureBand.Copy>
						<FeatureBand.Media>{chrome.scenes[spotlight.scene]}</FeatureBand.Media>
					</FeatureBand>
				) : null}

				<FeatureBand id="how-it-works" layout="steps" tone={stepsTone} mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{chrome.howItWorksBadge}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{chrome.howItWorksTitle}</LandingHeader.Title>
						<LandingHeader.Description>{chrome.howItWorksDescription}</LandingHeader.Description>
					</LandingHeader>
					<FeatureBand.Body>
						{content.steps.map((step) => (
							<StepList.Item key={step.title}>
								<StepList.Title>{step.title}</StepList.Title>
								<StepList.Body>{step.description}</StepList.Body>
							</StepList.Item>
						))}
					</FeatureBand.Body>
				</FeatureBand>

				<FaqBand id="faq" columns={2} tone={faqTone} mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{chrome.faqBadge}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{chrome.faqTitle}</LandingHeader.Title>
						<LandingHeader.Description>{chrome.faqDescription}</LandingHeader.Description>
					</LandingHeader>
					<FaqBand.Questions>
						<FaqAccordion items={firstFaqColumn} />
						{secondFaqColumn.length > 0 ? <FaqAccordion items={secondFaqColumn} /> : null}
					</FaqBand.Questions>
				</FaqBand>

				<ClosingBand
					id="start"
					isSignedIn={isSignedIn}
					title={chrome.finalCtaTitle}
					description={chrome.finalCtaBody}
					startLabel={chrome.startLabel}
					dashboardLabel={chrome.dashboardLabel}
				/>
			</>
		);
	};
}
