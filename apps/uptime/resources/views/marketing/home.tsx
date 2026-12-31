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

import { TurnstileWidget } from "@sdxc/captcha/turnstile/ui";
import { HoneypotFields } from "@sdxc/honeypot/ui";
import { Trans } from "@sdxc/i18n/ui";
import {
	AppWindowIcon,
	ArrowRightIcon,
	BoxesIcon,
	CirclePauseIcon,
	ClockIcon,
	CodeIcon,
	CreditCardIcon,
	FileTextIcon,
	GlobeIcon,
	HeartPulseIcon,
	LayersIcon,
	RefreshCwIcon,
	ShoppingCartIcon,
	TerminalIcon,
	TimerIcon,
	UsersIcon,
} from "@sdxc/icons";
import {
	flexRow,
	flexWrap,
	gap,
	grow,
	hstack,
	inlineFlex,
	items,
	shrink,
	vstack,
} from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { bs, is, mbs, mi, maxIs } from "@sdxc/u/size";
import { nowrap, text, textAlign } from "@sdxc/u/typography";
import { Button, LinkButton, TextField } from "@sdxc/ui";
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
} from "@sdxc/ui/landing";

import type { PricingEstimate } from "~/app/services/pricing-estimate";
import type { PricingCopyValues } from "~/resources/views/marketing/pricing-estimate";

import { TRIAL_URL_FIELD, TURNSTILE_FIELD } from "~/app/http/validators/trial";
import {
	BASE_PRICE_USD,
	FLOW_INTERVALS_SECONDS,
	INCLUDED_PINGS,
	PINGS_PER_BLOCK,
	PRICE_PER_BLOCK_USD,
	PRICE_PER_FLOW_RUN_USD,
} from "~/config/pricing";
import AuthCta from "~/resources/components/marketing/auth-cta";
import {
	BrowserScene,
	DnsScene,
	FlowScene,
	IntegrationsScene,
	McpScene,
	SslScene,
} from "~/resources/components/marketing/capability-scenes";
import ClosingBand from "~/resources/components/marketing/closing-band";
import FaqAccordion from "~/resources/components/marketing/faq-accordion";
import FlowDiagram from "~/resources/components/marketing/flow-diagram";
import ProductMockup from "~/resources/components/marketing/product-mockups";
import {
	AlertsScene,
	MonitorsScene,
	StatusPageScene,
} from "~/resources/components/marketing/product-scenes";
import PricingEstimateView from "~/resources/views/marketing/pricing-estimate";
import routes from "~/routes/web";

/**
 * Creating a monitor over the REST API, as the HTTP monitors reference documents it. The
 * host and fields are the public contract, so they stay literal.
 */
const CREATE_MONITOR_SH = `curl https://uptime.sergiodxa.com/api/v1/monitors \\
  -H "Authorization: Bearer uptime_your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Production API",
    "url": "https://api.example.com/health",
    "method": "GET",
    "expectedStatus": 200,
    "intervalSeconds": 60
  }'`;

/**
 * The mcp-bridge config an agent's client loads, identical to the one `/mcp` hands a
 * signed-in visitor: the endpoint and header are what a client copies verbatim.
 */
const MCP_JSON = `{
  "command": "npx",
  "args": [
    "-y",
    "@sdxc/mcp@latest",
    "https://uptime.sergiodxa.com/mcp",
    "--header",
    "Authorization:Bearer \${UPTIME_MCP_TOKEN}"
  ]
}`;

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
 * Nine capabilities, each linking to the page that argues it in full; nine fills three
 * rows of three, so no card sits alone on the last row.
 */
export function homeFeatures(t: Translate) {
	return [
		{
			title: t("landing.features.list.first.title"),
			description: t("landing.features.list.first.description"),
			href: routes.marketing.feature.href({ slug: "monitors" }),
			media: <MonitorsScene upLabel={t("statusPage.status.operational")} />,
		},
		{
			title: t("landing.features.list.second.title"),
			description: t("landing.features.list.second.description"),
			href: routes.marketing.feature.href({ slug: "alerts" }),
			media: (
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
					upLabel={t("statusPage.status.operational")}
				/>
			),
		},
		{
			title: t("landing.features.list.fourth.title"),
			description: t("landing.features.list.fourth.description"),
			href: routes.marketing.feature.href({ slug: "status-pages" }),
			media: <StatusPageScene banner={t("statusPage.banner.operational")} />,
		},
		{
			title: t("landing.features.list.fifth.title"),
			description: t("landing.features.list.fifth.description"),
			href: routes.marketing.feature.href({ slug: "ssl" }),
			media: <SslScene t={t} />,
		},
		{
			title: t("landing.features.list.sixth.title"),
			description: t("landing.features.list.sixth.description"),
			href: routes.marketing.feature.href({ slug: "dns" }),
			media: <DnsScene t={t} />,
		},
		{
			title: t("landing.features.list.seventh.title"),
			description: t("landing.features.list.seventh.description"),
			href: routes.marketing.feature.href({ slug: "integrations" }),
			media: <IntegrationsScene t={t} />,
		},
		{
			title: t("landing.features.list.eighth.title"),
			description: t("landing.features.list.eighth.description"),
			href: routes.marketing.feature.href({ slug: "flows" }),
			media: <FlowScene t={t} />,
		},
		{
			title: t("landing.features.list.ninth.title"),
			description: t("landing.features.list.ninth.description"),
			href: routes.browserFlows.href(),
			media: <BrowserScene />,
		},
		{
			title: t("landing.footer.sections.docs.mcp"),
			description: t("mcp.meta.description"),
			href: routes.mcp.index.href(),
			media: <McpScene />,
		},
	];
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
		let FEATURE_LINKS = homeFeatures(t);
		let FAQS = homeFaqs(t, values);
		let HERO_TRUST_INDICATORS = [
			t("landing.hero.trustIndicators.freeToStart"),
			t("landing.hero.trustIndicators.payForAutomation"),
			t("landing.hero.trustIndicators.cancelAnytime"),
		];

		/**
		 * Six of the smaller capabilities, two rows of three. API access is argued by the API
		 * and MCP band above, so it is not repeated here.
		 */
		let CAPABILITIES = (
			[
				{
					key: "maintenanceWindows",
					icon: <CirclePauseIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{
					key: "contentMonitoring",
					icon: <FileTextIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{
					key: "recoveryAlerts",
					icon: <RefreshCwIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{
					key: "alertCooldowns",
					icon: <TimerIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{ key: "customHeaders", icon: <CodeIcon size={20} strokeWidth={1.5} aria-hidden="true" /> },
				{
					key: "cronMonitoring",
					icon: <ClockIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
			] as const
		).map((feature) => ({
			icon: feature.icon,
			title: t(`landing.completeFeatureSet.list.${feature.key}.title`),
			description: t(`landing.completeFeatureSet.list.${feature.key}.description`),
		}));

		let USE_CASE_LINKS = (
			[
				{ key: "websiteMonitoring", slug: "website-monitoring", Icon: GlobeIcon },
				{ key: "apiMonitoring", slug: "api-monitoring", Icon: TerminalIcon },
				{ key: "saas", slug: "saas", Icon: AppWindowIcon },
				{ key: "microservices", slug: "microservices", Icon: BoxesIcon },
				{ key: "healthChecks", slug: "healthcheck", Icon: HeartPulseIcon },
				{ key: "ecommerce", slug: "ecommerce", Icon: ShoppingCartIcon },
			] as const
		).map((useCase) => ({
			icon: <useCase.Icon size={20} strokeWidth={1.5} aria-hidden="true" />,
			href: routes.marketing.useCase.href({ slug: useCase.slug }),
			title: t(`landing.useCases.list.${useCase.key}.title`),
			description: t(`landing.useCases.list.${useCase.key}.description`),
		}));

		/**
		 * The three audiences this row highlights, out of six `/for/:slug` pages — curated so
		 * each reads as a deliberate pick a visitor can act on. The other three stay reachable
		 * through the header's solutions menu, the footer and the sitemap.
		 */
		let AUDIENCE_LINKS = (
			[
				{ key: "agencies", slug: "agencies" },
				{ key: "soloDevelopers", slug: "solo-devs" },
				{ key: "startups", slug: "startups" },
			] as const
		).map((audience) => ({
			href: routes.marketing.audience.href({ slug: audience.slug }),
			label: t(`landing.useCases.audiences.${audience.key}`),
		}));

		/**
		 * The three reasons to keep reading, stated as checkable product facts: coverage,
		 * usage accounting, and cost. The cost line interpolates the pricing model's figures.
		 */
		let BENEFITS = (
			[
				{
					key: "everythingIncluded",
					icon: <LayersIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{
					key: "noMonitorMath",
					icon: <UsersIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{
					key: "payForUsage",
					icon: <CreditCardIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
			] as const
		).map((benefit) => ({
			icon: benefit.icon,
			title: t(`landing.benefits.list.${benefit.key}.title`),
			description: t(`landing.benefits.list.${benefit.key}.description`, values),
		}));

		/**
		 * Split into two balanced accordion columns, the longer half first. Each column's
		 * items carry independent `name`s, so a visitor can open several answers across
		 * columns at once.
		 */
		let faqSplitIndex = Math.ceil(FAQS.length / 2);
		let firstFaqColumn = FAQS.slice(0, faqSplitIndex);
		let secondFaqColumn = FAQS.slice(faqSplitIndex);

		return (
			<>
				{" "}
				<LandingHero layout="split" tone="tinted" entrance>
					<LandingHero.Header>
						<LandingHeader.Eyebrow variant="pill">{t("landing.hero.pill")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>
							<Trans
								intl={intl}
								i18nKey="landing.hero.title"
								components={{ strong: <AccentText>{""}</AccentText> }}
							/>
						</LandingHeader.Title>
						<LandingHeader.Description>{t("landing.hero.description")}</LandingHeader.Description>
						<LandingHeader.Actions>
							<div mix={[vstack({ gap: 4, align: "start" }), is("full")]}>
								<div mix={[inlineFlex(), flexWrap(), items("center"), gap(3)]}>
									<AuthCta
										isSignedIn={isSignedIn}
										dashboardLabel={t("landing.hero.cta.in")}
										startLabel={t("landing.hero.cta.out")}
										icon={<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />}
									/>
									<LinkButton href="#pricing" color="neutral" variant="outline" size="lg">
										{t("landing.hero.cta.pricing")}
									</LinkButton>
								</div>
								<CheckList orientation="horizontal">
									{HERO_TRUST_INDICATORS.map((indicator) => (
										<CheckRow key={indicator}>{indicator}</CheckRow>
									))}
								</CheckList>
							</div>
						</LandingHeader.Actions>
					</LandingHero.Header>
					<LandingHero.Media>
						<ProductMockup area="dashboard" t={t} />
					</LandingHero.Media>
				</LandingHero>
				<LandingSection spacing="compact" mix={[viewReveal()]}>
					<StatStrip size="display" variant="gap" align="center">
						{figures.map((figure) => (
							<StatStrip.Item key={figure.label}>
								<StatStrip.Figure>{figure.value}</StatStrip.Figure>
								<StatStrip.Label>{figure.label}</StatStrip.Label>
							</StatStrip.Item>
						))}
					</StatStrip>
				</LandingSection>
				<LandingSection id="try" spacing="compact" tone="tinted" inset mix={[viewReveal()]}>
					<LandingHeader layout="center">
						<LandingHeader.Title>{t("landing.try.title")}</LandingHeader.Title>
						<LandingHeader.Description>{t("landing.try.description")}</LandingHeader.Description>
					</LandingHeader>
					<form
						method="post"
						action={routes.trial.check.action.href()}
						mix={[
							vstack({ gap: 3, align: "center" }),
							mi("auto"),
							is("full"),
							maxIs("560px"),
							media("(min-width: 640px)", [flexRow(), items("end"), gap(3)]),
						]}
					>
						<HoneypotFields {...honeypot} />
						<TextField
							name={TRIAL_URL_FIELD}
							type="url"
							placeholder={t("landing.try.placeholder")}
							autoComplete="url"
							required
							mix={[grow(1), is("full"), textAlign("start")]}
						>
							<TextField.Label>{t("landing.try.label")}</TextField.Label>
						</TextField>
						{turnstileSiteKey === null ? null : (
							<TurnstileWidget siteKey={turnstileSiteKey} field={TURNSTILE_FIELD} theme="auto" />
						)}
						<Button type="submit" mix={[shrink(0), nowrap(), bs(10)]}>
							{t("landing.try.submit")}
						</Button>
					</form>
				</LandingSection>
				<LandingSection id="benefits" mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.benefits.badge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.benefits.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.benefits.description")}
						</LandingHeader.Description>
					</LandingHeader>
					<Feature.Grid variant="list" columns={3}>
						{BENEFITS.map((benefit) => (
							<Feature key={benefit.title}>
								<Feature.Icon>{benefit.icon}</Feature.Icon>
								<Feature.Title>{benefit.title}</Feature.Title>
								<Feature.Description>{benefit.description}</Feature.Description>
							</Feature>
						))}
					</Feature.Grid>
				</LandingSection>
				<LandingSection id="features" tone="tinted" mix={[viewReveal()]}>
					<LandingHeader layout="split">
						<LandingHeader.Eyebrow>{t("landing.features.badge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.features.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.features.description")}
						</LandingHeader.Description>
					</LandingHeader>
					<Feature.Grid columns={3}>
						{FEATURE_LINKS.map((feature) => (
							<Feature key={feature.href} href={feature.href}>
								<Feature.Media>{feature.media}</Feature.Media>
								<Feature.Title>{feature.title}</Feature.Title>
								<Feature.Description>{feature.description}</Feature.Description>
								<Feature.Action>
									<Feature.Link href={feature.href} data-rmx-prefetch="intent">
										{t("landing.features.learnMore")}
									</Feature.Link>
								</Feature.Action>
							</Feature>
						))}
					</Feature.Grid>
				</LandingSection>
				<FeatureBand id="agents" layout="split" lean="media" mix={[viewReveal()]}>
					<FeatureBand.Copy>
						<LandingHeader>
							<LandingHeader.Eyebrow>{t("mcp.tools.badge")}</LandingHeader.Eyebrow>
							<LandingHeader.Title>{t("mcp.tools.title")}</LandingHeader.Title>
							<LandingHeader.Description>{t("mcp.tools.description")}</LandingHeader.Description>
						</LandingHeader>
						<div mix={[vstack({ gap: 6, align: "start" })]}>
							<CheckList>
								<CheckRow>{t("mcp.tools.api")}</CheckRow>
								<CheckRow>{t("mcp.tools.scopes")}</CheckRow>
								<CheckRow>{t("mcp.tools.remote")}</CheckRow>
							</CheckList>
							<LinkButton
								href={routes.mcp.index.href()}
								prefetch="intent"
								color="neutral"
								variant="outline"
							>
								{t("landing.footer.sections.docs.mcp")}
								<ArrowRightIcon size={16} strokeWidth={1.5} aria-hidden="true" />
							</LinkButton>
						</div>
					</FeatureBand.Copy>
					<FeatureBand.Media>
						<CodeStage variant="code" name="uptime-home-api">
							<CodeStage.Header>
								<CodeStage.Tabs>
									<CodeStage.Tab value="create-monitor" defaultChecked>
										create-monitor.sh
									</CodeStage.Tab>
									<CodeStage.Tab value="mcp">mcp.json</CodeStage.Tab>
								</CodeStage.Tabs>
							</CodeStage.Header>
							<CodeStage.Panels>
								<CodeStage.Panel value="create-monitor" language="sh">
									{CREATE_MONITOR_SH}
								</CodeStage.Panel>
								<CodeStage.Panel value="mcp" language="json">
									{MCP_JSON}
								</CodeStage.Panel>
							</CodeStage.Panels>
						</CodeStage>
					</FeatureBand.Media>
				</FeatureBand>
				<FeatureBand id="flows" layout="split" lean="media" mix={[viewReveal()]}>
					<FeatureBand.Copy>
						<LandingHeader>
							<LandingHeader.Eyebrow>{t("landing.flows.badge")}</LandingHeader.Eyebrow>
							<LandingHeader.Title>{t("landing.flows.title")}</LandingHeader.Title>
							<LandingHeader.Description>
								{t("landing.flows.description")}
							</LandingHeader.Description>
						</LandingHeader>
						<div mix={[hstack({ gap: 3 }), flexWrap()]}>
							<LinkButton
								href={routes.marketing.feature.href({ slug: "flows" })}
								prefetch="intent"
								color="neutral"
								variant="outline"
							>
								{t("landing.flows.link")}
								<ArrowRightIcon size={16} strokeWidth={1.5} aria-hidden="true" />
							</LinkButton>
							<LinkButton
								href={routes.browserFlows.href()}
								prefetch="intent"
								color="neutral"
								variant="ghost"
							>
								{t("landing.browserExamples.learnMore")}
							</LinkButton>
						</div>
					</FeatureBand.Copy>
					<FeatureBand.Media>
						<FlowDiagram
							labels={{
								name: t("landing.flows.diagram.name"),
								pause: t("landing.flows.diagram.pause"),
								schedule: t("landing.flows.diagram.schedule"),
								scheduleDetail: t("landing.flows.diagram.scheduleDetail", {
									minutes: FLOW_INTERVALS_SECONDS[0] / 60,
								}),
								steps: [
									t("landing.flows.diagram.signIn"),
									t("landing.flows.diagram.token"),
									t("landing.flows.diagram.call"),
									t("landing.flows.diagram.check"),
								],
								passed: t("landing.flows.diagram.passed"),
								alert: t("landing.flows.diagram.alert"),
							}}
						/>
					</FeatureBand.Media>
				</FeatureBand>
				<LandingSection mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.completeFeatureSet.badge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.completeFeatureSet.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.completeFeatureSet.description")}
						</LandingHeader.Description>
					</LandingHeader>
					<Feature.Grid variant="list" columns={3}>
						{CAPABILITIES.map((capability) => (
							<Feature key={capability.title}>
								<Feature.Icon>{capability.icon}</Feature.Icon>
								<Feature.Title>{capability.title}</Feature.Title>
								<Feature.Description>{capability.description}</Feature.Description>
							</Feature>
						))}
					</Feature.Grid>
				</LandingSection>
				<LandingSection id="use-cases" tone="tinted" mix={[viewReveal()]}>
					<LandingHeader layout="split">
						<LandingHeader.Eyebrow>{t("landing.useCases.badge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.useCases.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.useCases.description")}
						</LandingHeader.Description>
					</LandingHeader>
					<Feature.Grid columns={3}>
						{USE_CASE_LINKS.map((useCase) => (
							<Feature key={useCase.href} href={useCase.href}>
								<Feature.Icon>{useCase.icon}</Feature.Icon>
								<Feature.Title>{useCase.title}</Feature.Title>
								<Feature.Description>{useCase.description}</Feature.Description>
								<Feature.Action>
									<Feature.Link href={useCase.href} data-rmx-prefetch="intent">
										{t("landing.useCases.learnMore")}
									</Feature.Link>
								</Feature.Action>
							</Feature>
						))}
					</Feature.Grid>
					<div mix={[vstack({ gap: 4, align: "start" }), mbs(12)]}>
						<p mix={[text("sm")]}>{t("landing.useCases.tailoredFor")}</p>
						<div mix={[hstack({ gap: 3 }), flexWrap()]}>
							{AUDIENCE_LINKS.map((audience) => (
								<LinkButton
									key={audience.href}
									href={audience.href}
									prefetch="intent"
									color="neutral"
									variant="surface"
								>
									{audience.label}
								</LinkButton>
							))}
						</div>
					</div>
				</LandingSection>
				<LandingSection id="pricing" mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.pricing.badge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.pricing.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.pricing.description")}
						</LandingHeader.Description>
					</LandingHeader>
					<PricingEstimateView estimate={estimate} t={t} values={values} action="#pricing" />
				</LandingSection>
				<FaqBand id="faq" columns={2} tone="tinted" mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.faq.badge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.faq.title")}</LandingHeader.Title>
						<LandingHeader.Description>{t("landing.faq.description")}</LandingHeader.Description>
					</LandingHeader>
					<FaqBand.Questions>
						<FaqAccordion items={firstFaqColumn} />
						<FaqAccordion items={secondFaqColumn} />
					</FaqBand.Questions>
				</FaqBand>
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
