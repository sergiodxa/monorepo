/**
 * `/browser-flows` — the dedicated selling page for real-browser click-through
 * monitoring. Lives outside the shared `/features/:slug` template so the hero can
 * lead with the specs themselves and price the browser meter apart from pings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	AppWindowIcon,
	ArrowRightIcon,
	GlobeIcon,
	LogInIcon,
	MousePointerClickIcon,
	ShoppingCartIcon,
} from "@sdxc/icons";
import { flexWrap, gap, inlineFlex, items } from "@sdxc/u/layout";
import { maxIs, mbs, mi } from "@sdxc/u/size";
import { tabSize, text, textAlign } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import {
	AccentText,
	CheckList,
	CheckRow,
	CodeStage,
	FaqBand,
	Feature,
	FeatureBand,
	LandingHeader,
	LandingHero,
	LandingSection,
	StatStrip,
	StepList,
	TypedTerminal,
} from "@sdxc/ui/landing";
import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { productPageSchema, SEO } from "~/app/initializers/seo";
import {
	DEFAULT_FLOW_INTERVAL_SECONDS,
	FLOW_INTERVALS_SECONDS,
	FREE_TRIAL_DAYS,
} from "~/config/pricing";
import AuthCta from "~/resources/components/marketing/auth-cta";
import ClosingBand from "~/resources/components/marketing/closing-band";
import FaqAccordion from "~/resources/components/marketing/faq-accordion";
import ProductMockup from "~/resources/components/marketing/product-mockups";
import { BROWSER_FLOW_EXAMPLES, browserFlowsPage } from "~/resources/content/browser-flows";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import routes from "~/routes/web";

/** The icon each example card leads with, keyed like the examples themselves. */
const EXAMPLE_ICONS = {
	signIn: <LogInIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
	checkout: <ShoppingCartIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
	spa: <AppWindowIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
} as const;

/** GET /browser-flows — the browser-flow product landing. */
export default createAction(routes.browserFlows, async (ctx) => {
	let isSignedIn = getViewer() !== null;
	let chrome = buildMarketingChrome(ctx.intl.t);
	let t = ctx.intl.t;
	let page = browserFlowsPage;
	let tryLabel = t("landing.hero.cta.try", { days: FREE_TRIAL_DAYS });

	/** Splits the FAQ across both columns, the longer half first. */
	let faqSplitIndex = Math.ceil(page.faqs.length / 2);

	/**
	 * The schedule figures read from the same list the flow form offers, so the page can never
	 * advertise a cadence a flow cannot be saved with.
	 */
	let figures = [
		{ label: page.pricing.figureLabel, value: page.pricing.figure },
		{
			label: t("browserFlows.figures.fastest.label"),
			value: t("browserFlows.figures.fastest.value", {
				minutes: FLOW_INTERVALS_SECONDS[0] / 60,
			}),
		},
		{
			label: t("browserFlows.figures.default.label"),
			value: t("browserFlows.figures.default.value", {
				hours: DEFAULT_FLOW_INTERVAL_SECONDS / 3600,
			}),
		},
	];

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={page.metaTitle}
			locale={ctx.locale}
			seo={{
				description: page.metaDescription,
				canonical: SEO.canonical(ctx.url),
				schema: productPageSchema({
					name: "Browser Flow Monitoring",
					description: page.metaDescription,
					url: ctx.url,
					featureList: [
						"Real Browser Run sessions",
						"Accessibility role and name addressing",
						"Per-run metering separate from pings",
					],
					faqs: page.faqs,
				}),
			}}
		>
			<MarketingLayout isSignedIn={isSignedIn} {...chrome}>
				<LandingHero layout="split" tone="tinted" entrance>
					<LandingHero.Header>
						<LandingHeader.Eyebrow variant="pill">
							{t("browserFlows.eyebrow")}
						</LandingHeader.Eyebrow>
						<LandingHeader.Title>
							{page.title} <AccentText>{page.highlight}</AccentText>
						</LandingHeader.Title>
						<LandingHeader.Description>{page.description}</LandingHeader.Description>
						<LandingHeader.Actions>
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
										{tryLabel}
										<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />
									</LinkButton>
								)}
								<LinkButton href="#pricing" color="neutral" variant="outline" size="lg">
									{t("landing.hero.cta.pricing")}
								</LinkButton>
							</div>
						</LandingHeader.Actions>
					</LandingHero.Header>
					<LandingHero.Media>
						<ProductMockup area="flow" t={t} />
					</LandingHero.Media>
				</LandingHero>

				<LandingSection id="examples" mix={[viewReveal()]}>
					<LandingHeader layout="center">
						<LandingHeader.Eyebrow>{page.examples.badge}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{page.examples.title}</LandingHeader.Title>
						<LandingHeader.Description>{page.examples.description}</LandingHeader.Description>
					</LandingHeader>
					<CodeStage id="browser-flow-examples" variant="code" name="browser-flow-examples">
						<CodeStage.Header>
							<CodeStage.Tabs>
								{BROWSER_FLOW_EXAMPLES.map((example, index) => (
									<CodeStage.Tab value={example.key} defaultChecked={index === 0}>
										{example.tab}
									</CodeStage.Tab>
								))}
							</CodeStage.Tabs>
						</CodeStage.Header>
						<CodeStage.Panels>
							{BROWSER_FLOW_EXAMPLES.map((example) => (
								<CodeStage.Panel value={example.key} mix={[tabSize()]}>
									{example.source}
								</CodeStage.Panel>
							))}
						</CodeStage.Panels>
					</CodeStage>
					<Feature.Grid columns={3} mix={[mbs(8)]}>
						{BROWSER_FLOW_EXAMPLES.map((example) => (
							<Feature key={example.key}>
								<Feature.Icon tone="brand">{EXAMPLE_ICONS[example.key]}</Feature.Icon>
								<Feature.Title>{example.title}</Feature.Title>
								<Feature.Description>{example.description}</Feature.Description>
							</Feature>
						))}
					</Feature.Grid>
				</LandingSection>

				<LandingSection tone="tinted" mix={[viewReveal()]}>
					<LandingHeader layout="center">
						<LandingHeader.Eyebrow>{page.contrast.badge}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{page.contrast.title}</LandingHeader.Title>
						<LandingHeader.Description>{page.contrast.description}</LandingHeader.Description>
					</LandingHeader>
					<Feature.Grid columns={2}>
						{[
							{
								column: page.contrast.http,
								icon: <GlobeIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
							},
							{
								column: page.contrast.browser,
								icon: <MousePointerClickIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
							},
						].map(({ column, icon }) => (
							<Feature key={column.title}>
								<Feature.Icon tone="brand">{icon}</Feature.Icon>
								<Feature.Title>{column.title}</Feature.Title>
								<Feature.Description>
									<CheckList>
										{column.points.map((point) => (
											<CheckRow key={point}>{point}</CheckRow>
										))}
									</CheckList>
								</Feature.Description>
							</Feature>
						))}
					</Feature.Grid>
				</LandingSection>

				<LandingSection id="pricing" mix={[viewReveal()]}>
					<LandingHeader layout="center">
						<LandingHeader.Eyebrow>{page.pricing.badge}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{page.pricing.title}</LandingHeader.Title>
						<LandingHeader.Description>{page.pricing.description}</LandingHeader.Description>
					</LandingHeader>
					<StatStrip size="display" variant="gap" align="center">
						{figures.map((figure) => (
							<StatStrip.Item key={figure.label}>
								<StatStrip.Figure>{figure.value}</StatStrip.Figure>
								<StatStrip.Label>{figure.label}</StatStrip.Label>
							</StatStrip.Item>
						))}
					</StatStrip>
					<p mix={[mbs(8), mi("auto"), maxIs("60ch"), text("sm"), textAlign("center")]}>
						{page.pricing.note}
					</p>
				</LandingSection>

				<FeatureBand
					id="how-it-works"
					layout="split"
					lean="media"
					tone="tinted"
					mix={[viewReveal()]}
				>
					<FeatureBand.Copy>
						<LandingHeader>
							<LandingHeader.Eyebrow>{page.steps.badge}</LandingHeader.Eyebrow>
							<LandingHeader.Title>{page.steps.title}</LandingHeader.Title>
							<LandingHeader.Description>{page.steps.description}</LandingHeader.Description>
						</LandingHeader>
						<StepList variant="timeline">
							{page.steps.list.map((step) => (
								<StepList.Item key={step.title}>
									<StepList.Title>{step.title}</StepList.Title>
									<StepList.Body>{step.description}</StepList.Body>
								</StepList.Item>
							))}
						</StepList>
					</FeatureBand.Copy>
					<FeatureBand.Media>
						<TypedTerminal
							aria-label={page.steps.diagram.name}
							pauseLabel={t("landing.flows.diagram.pause")}
							lines={[
								...page.steps.diagram.code.map((text) => ({ kind: "input" as const, text })),
								{
									kind: "output",
									status: "ok",
									text: t("browserFlows.terminal.passed", {
										steps: page.steps.diagram.code.length,
										seconds: 2.1,
									}),
								},
								{
									kind: "output",
									status: "muted",
									text: t("browserFlows.terminal.nextRun", {
										minutes: FLOW_INTERVALS_SECONDS[0] / 60,
									}),
								},
							]}
						>
							<TypedTerminal.Title>{page.steps.diagram.file}</TypedTerminal.Title>
						</TypedTerminal>
					</FeatureBand.Media>
				</FeatureBand>

				<FaqBand id="faq" columns={2} mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.faq.badge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("browserFlows.faq.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("browserFlows.faq.description")}
						</LandingHeader.Description>
					</LandingHeader>
					<FaqBand.Questions>
						<FaqAccordion items={page.faqs.slice(0, faqSplitIndex)} />
						<FaqAccordion items={page.faqs.slice(faqSplitIndex)} />
					</FaqBand.Questions>
				</FaqBand>

				<ClosingBand
					id="start"
					isSignedIn={isSignedIn}
					title={page.finalCta.title}
					description={page.finalCta.body}
					startLabel={chrome.startLabel}
					dashboardLabel={chrome.dashboardLabel}
					secondary={
						isSignedIn ? null : (
							<LinkButton
								href={routes.trial.check.index.href()}
								color="neutral"
								variant="ghost"
								size="lg"
							>
								{tryLabel}
							</LinkButton>
						)
					}
				/>
			</MarketingLayout>
		</DocumentLayout>,
	);
});
