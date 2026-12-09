/**
 * `/features/:slug` controller. Looks up the slug in `resources/content/marketing.ts`'s
 * `features` record and renders the feature page on the landing components the home uses;
 * an unknown slug renders the same 404 the router's `defaultHandler` uses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { redirect } from "@sdxc/http/response";
import { ArrowRightIcon, Icon } from "@sdxc/icons";
import { flexWrap, gap, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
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
} from "@sdxc/ui/landing";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { productPageSchema, SEO } from "~/app/initializers/seo";
import { FREE_TRIAL_DAYS } from "~/config/pricing";
import AuthCta from "~/resources/components/marketing/auth-cta";
import { IntegrationsScene, SslScene } from "~/resources/components/marketing/capability-scenes";
import ClosingBand from "~/resources/components/marketing/closing-band";
import FaqAccordion from "~/resources/components/marketing/faq-accordion";
import FlowRunsTicker from "~/resources/components/marketing/flow-runs-ticker";
import ProductMockup, { FEATURE_MOCKUPS } from "~/resources/components/marketing/product-mockups";
import { AlertsScene } from "~/resources/components/marketing/product-scenes";
import {
	BACKUP_SH,
	CREATE_MONITOR_SH,
	CRONTAB,
	MCP_JSON,
	THEME_LAYOUT_LIQUID,
	THEME_SERVICE_LIQUID,
	ZONE_FILE,
} from "~/resources/content/code-samples";
import { features, isFeatureSlug } from "~/resources/content/marketing";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import NotFoundView from "~/resources/views/not-found";
import routes from "~/routes/web";

/**
 * A product scene standing alone as a band's visual, named for assistive technology the way
 * a mockup is, since the scene itself is decorative.
 */
function Scene(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<div role="img" aria-label={handle.props.label}>
			{handle.props.children}
		</div>
	);
}

/**
 * The companion visual a feature's "how it works" band shows beside its steps: the moment
 * the steps lead to, the next part of the product, or the code a reader pastes, so the band
 * never repeats the hero's mockup.
 *
 * @param slug The feature page's slug.
 * @param t The request's translator, for the mockups' and diagram's product copy.
 * @returns The visual, falling back to the dashboard for a slug with none of its own.
 */
function featureCompanion(slug: string, t: Translate): RemixNode {
	switch (slug) {
		case "alerts":
			return (
				<Scene label={t("landing.marketingPage.companions.alerts")}>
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
				</Scene>
			);
		case "integrations":
			return (
				<Scene label={t("landing.marketingPage.companions.integrations")}>
					<IntegrationsScene t={t} />
				</Scene>
			);
		case "ssl":
			return (
				<Scene label={t("landing.marketingPage.companions.ssl")}>
					<SslScene t={t} />
				</Scene>
			);
		case "teams":
			return <ProductMockup area="api-keys" t={t} />;
		case "maintenance":
			return <ProductMockup area="status-page" t={t} />;
		case "content-monitoring":
			return <ProductMockup area="alerts" t={t} />;
		case "api":
			return (
				<CodeStage variant="code" name="uptime-feature-api">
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
			);
		case "cron-jobs":
			return (
				<CodeStage variant="code" name="uptime-feature-cron" language="sh">
					<CodeStage.Header>
						<CodeStage.Tabs>
							<CodeStage.Tab value="crontab" defaultChecked>
								crontab
							</CodeStage.Tab>
							<CodeStage.Tab value="backup">backup.sh</CodeStage.Tab>
						</CodeStage.Tabs>
					</CodeStage.Header>
					<CodeStage.Panels>
						<CodeStage.Panel value="crontab">{CRONTAB}</CodeStage.Panel>
						<CodeStage.Panel value="backup">{BACKUP_SH}</CodeStage.Panel>
					</CodeStage.Panels>
				</CodeStage>
			);
		case "status-pages":
			return (
				<CodeStage variant="code" name="uptime-feature-theme" language="liquid">
					<CodeStage.Header>
						<CodeStage.Tabs>
							<CodeStage.Tab value="layout" defaultChecked>
								layout.liquid
							</CodeStage.Tab>
							<CodeStage.Tab value="service">service.liquid</CodeStage.Tab>
						</CodeStage.Tabs>
					</CodeStage.Header>
					<CodeStage.Panels>
						<CodeStage.Panel value="layout">{THEME_LAYOUT_LIQUID}</CodeStage.Panel>
						<CodeStage.Panel value="service">{THEME_SERVICE_LIQUID}</CodeStage.Panel>
					</CodeStage.Panels>
				</CodeStage>
			);
		case "dns":
			return (
				<CodeStage variant="code" lineNumbers>
					<CodeStage.Header>
						<CodeStage.Title>example.com.zone</CodeStage.Title>
					</CodeStage.Header>
					<CodeStage.Body>{ZONE_FILE}</CodeStage.Body>
				</CodeStage>
			);
		case "flows":
			return <FlowRunsTicker t={t} />;
		default:
			return <ProductMockup area="dashboard" t={t} />;
	}
}

/**
 * GET /features/:slug — a feature marketing page. The schema `name` strips the
 * meta title's "| Uptime …" suffix: a schema name just names the capability, where
 * the page `<title>` also has to place it in the site.
 */
export default createAction(routes.marketing.feature, async (ctx) => {
	let { slug } = s.parse(s.object({ slug: s.string() }), ctx.params);

	if (slug === "browser-flows") {
		return redirect(routes.browserFlows.href(), { status: redirect.Status.Permanent });
	}

	let t = ctx.intl.t;
	let isSignedIn = getViewer() !== null;
	let chrome = buildMarketingChrome(t);

	let content = features[slug];
	if (!content || !isFeatureSlug(slug)) {
		let props = {
			title: t("notFound.title"),
			description: t("notFound.description"),
		};
		return ctx.render(
			<DocumentLayout assets={ctx.assets} title={props.title}>
				<NotFoundView {...props} goBackHomeLabel={t("notFound.goBackHome")} />
			</DocumentLayout>,
			{ status: 404 },
		);
	}

	let schemaName = content.metaTitle.split("|")[0]?.trim() || content.metaTitle;
	let companion = featureCompanion(slug, t);

	/** Two balanced accordion columns, the longer half first. */
	let faqSplitIndex = Math.ceil(content.faqs.length / 2);
	let firstFaqColumn = content.faqs.slice(0, faqSplitIndex);
	let secondFaqColumn = content.faqs.slice(faqSplitIndex);

	/**
	 * Four capabilities fill two rows of two and six fill two rows of three; any other count
	 * runs three across, where the grid widens the last row's cards to the full width.
	 */
	let featureColumns: 2 | 3 = content.features.length === 4 ? 2 : 3;
	let featureGrid = content.featureGrid ?? "cards";

	let steps = content.steps.map((step) => (
		<StepList.Item key={step.title}>
			<StepList.Title>{step.title}</StepList.Title>
			<StepList.Body>{step.description}</StepList.Body>
		</StepList.Item>
	));

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={content.metaTitle}
			locale={ctx.locale}
			seo={{
				description: content.metaDescription,
				canonical: SEO.canonical(ctx.url),
				schema: productPageSchema({
					name: schemaName,
					description: content.metaDescription,
					url: ctx.url,
					featureList: content.features.map((feature) => feature.title),
					faqs: content.faqs,
				}),
			}}
		>
			<MarketingLayout isSignedIn={isSignedIn} {...chrome}>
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
											{t("landing.hero.cta.try", { days: FREE_TRIAL_DAYS })}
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
										{t("landing.hero.cta.pricing")}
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
					<LandingHero.Media>
						<ProductMockup area={FEATURE_MOCKUPS[slug] ?? "dashboard"} t={t} />
					</LandingHero.Media>
				</LandingHero>

				{content.trustIndicators ? (
					<LandingSection spacing="compact" mix={[viewReveal()]}>
						<StatStrip size="display" variant="gap" align="center">
							{content.trustIndicators.map((indicator) => (
								<StatStrip.Item key={indicator.label}>
									<StatStrip.Figure>{indicator.value}</StatStrip.Figure>
									<StatStrip.Label>{indicator.label}</StatStrip.Label>
								</StatStrip.Item>
							))}
						</StatStrip>
					</LandingSection>
				) : null}

				<LandingSection id="features" tone="tinted" mix={[viewReveal()]}>
					<LandingHeader layout="center">
						<LandingHeader.Eyebrow>
							{t("landing.marketingPage.everythingBadge")}
						</LandingHeader.Eyebrow>
						<LandingHeader.Title>
							{t(`landing.marketingPage.featureBands.${slug}.features`)}
						</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.marketingPage.everythingDescription")}
						</LandingHeader.Description>
					</LandingHeader>
					<Feature.Grid columns={featureColumns} variant={featureGrid}>
						{content.features.map((feature) => (
							<Feature key={feature.title}>
								{feature.icon ? (
									<Feature.Icon tone="brand">
										<Icon name={feature.icon} size={20} strokeWidth={1.5} aria-hidden="true" />
									</Feature.Icon>
								) : null}
								<Feature.Title>{feature.title}</Feature.Title>
								<Feature.Description>{feature.description}</Feature.Description>
							</Feature>
						))}
					</Feature.Grid>
				</LandingSection>

				<FeatureBand id="how-it-works" layout="split" lean="media" mix={[viewReveal()]}>
					<FeatureBand.Copy>
						<LandingHeader>
							<LandingHeader.Eyebrow>
								{t("landing.marketingPage.howItWorksBadge")}
							</LandingHeader.Eyebrow>
							<LandingHeader.Title>
								{t(`landing.marketingPage.featureBands.${slug}.steps`)}
							</LandingHeader.Title>
							<LandingHeader.Description>
								{t("landing.marketingPage.howItWorksDescription")}
							</LandingHeader.Description>
						</LandingHeader>
						<StepList variant="timeline">{steps}</StepList>
					</FeatureBand.Copy>
					<FeatureBand.Media>{companion}</FeatureBand.Media>
				</FeatureBand>

				<FaqBand id="faq" columns={2} tone="tinted" mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.marketingPage.faqBadge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.marketingPage.faqTitle")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.marketingPage.faqDescription")}
						</LandingHeader.Description>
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
					startLabel={chrome.startLabel}
					dashboardLabel={chrome.dashboardLabel}
				/>
			</MarketingLayout>
		</DocumentLayout>,
	);
});
