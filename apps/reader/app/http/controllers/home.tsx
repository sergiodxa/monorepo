/**
 * Home controller for `/`. It shows a visitor the reader at work — the queue, a post read in
 * place, a feed's own page — and argues each claim with the product doing it, and sends a
 * signed-in reader straight to their queue. It is also where `requireUser` redirects.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { Trans } from "@sdxc/i18n/ui";
import { EyeOffIcon, FileClockIcon, LinkIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import {
	AccentText,
	ClosingCta,
	FaqBand,
	Feature,
	FeatureBand,
	LandingHeader,
	LandingHero,
	LandingSection,
	SegmentedStage,
	StatStrip,
} from "@sdxc/ui/landing";
import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { SEO, productSchema, publisherSchema } from "~/app/initializers/seo";
import { devLoginEnabled } from "~/app/services/dev-login";
import { TIER_LIMITS } from "~/app/services/entitlement";
import { HISTORY_ENTRY_LIMIT } from "~/app/services/history";
import { visitLanding } from "~/app/services/support/reach";
import { COMPARISON_SLUGS, FEATURE_KEYS, USE_CASE_SLUGS } from "~/config/marketing";
import { POLL_FLOOR_MS } from "~/database/feed-schema";
import { Checks, FaqColumn, MoreLink } from "~/resources/components/marketing/bands";
import { FEATURE_CARD_SCENES } from "~/resources/components/marketing/feature-scenes";
import { landingTranslate } from "~/resources/components/marketing/figures";
import PlansTable from "~/resources/components/marketing/plans-table";
import {
	ArticleView,
	FeedView,
	QueueView,
	ReaderWindow,
} from "~/resources/components/marketing/reader-window";
import RefreshDiagram from "~/resources/components/marketing/refresh-diagram";
import { FiltersScene, formatInterval } from "~/resources/components/marketing/scenes";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { SignIn } from "~/resources/layouts/marketing";
import routes from "~/routes/web";

/** The features the home's card grid links to; freshness and filters have bands of their own. */
const CARD_FEATURES = [
	"articles",
	"search",
	"notifications",
	"organize",
	"your-data",
	"agents",
] as const;

/** The FAQ's questions, in the order a visitor asks them. */
const FAQ_KEYS = ["anyFeed", "free", "over", "apps", "move", "privacy"] as const;

/** The privacy band's three facts, each a rule the app's code enforces. */
const PRIVACY_FACTS = [
	{ key: "logs", icon: <EyeOffIcon size={20} strokeWidth={1.5} aria-hidden="true" /> },
	{ key: "links", icon: <LinkIcon size={20} strokeWidth={1.5} aria-hidden="true" /> },
	{ key: "retention", icon: <FileClockIcon size={20} strokeWidth={1.5} aria-hidden="true" /> },
] as const;

/**
 * GET / — the landing page for a visitor, or a redirect to the queue for a signed-in
 * reader, since the landing has nothing to tell somebody who already reads here.
 */
export default createAction(routes.home, (ctx) => {
	let viewer = getViewer();
	if (viewer) {
		/** A visitor is sent to the first page the reader they are helping allowed. */
		let landing = viewer.visit ? visitLanding(viewer.visit.permissions) : null;
		return redirect(landing ?? routes.reading.index.href(), { status: redirect.Status.SeeOther });
	}

	let t = landingTranslate(ctx.intl, ctx.locale);
	let count = (value: number) => value.toLocaleString(ctx.locale);

	/**
	 * Every figure is read from the code that enforces it: the Free plan's feed and post
	 * caps, the busiest feed's fetch interval, and the history a new follow walks.
	 */
	let figures = [
		{ value: count(TIER_LIMITS.free.feeds), label: t("landing.figures.feeds") },
		{ value: count(TIER_LIMITS.free.posts), label: t("landing.figures.posts") },
		{ value: formatInterval(POLL_FLOOR_MS), label: t("landing.figures.interval") },
		{ value: count(HISTORY_ENTRY_LIMIT), label: t("landing.figures.history") },
	];

	let faqs = FAQ_KEYS.map((key) => ({
		key,
		question: t(`landing.faq.${key}.q`),
		answer: t(`landing.faq.${key}.a`),
	}));
	let half = Math.ceil(faqs.length / 2);

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("landing.meta.title")}
			description={t("landing.meta.description")}
			locale={ctx.locale}
			seo={{
				canonical: SEO.canonical(ctx.url),
				schema: [
					publisherSchema(),
					SEO.schema.website({ description: t("landing.meta.description") }),
					productSchema({
						name: t("app.name"),
						description: t("landing.meta.description"),
						url: routes.home.href(),
						featureList: CARD_FEATURES.map((slug) =>
							t(`landing.features.cards.${FEATURE_KEYS[slug]}.title`),
						),
						offer: {
							price: "0",
							priceCurrency: "USD",
							description: t("settings.plan.names.free"),
						},
					}),
					SEO.schema.faq(faqs.map(({ question, answer }) => ({ question, answer }))),
				],
			}}
		>
			<MarketingLayout t={t} isSignedIn={false} devLogin={devLoginEnabled(ctx.url)}>
				<LandingHero entrance>
					<LandingHero.Header>
						<LandingHeader.Eyebrow variant="mono">
							{t("landing.hero.eyebrow")}
						</LandingHeader.Eyebrow>
						<LandingHeader.Title>
							<Trans
								intl={ctx.intl}
								i18nKey="landing.hero.title"
								components={{ strong: <AccentText>{""}</AccentText> }}
							/>
						</LandingHeader.Title>
						<LandingHeader.Description>{t("landing.hero.description")}</LandingHeader.Description>
						<LandingHeader.Actions>
							<div mix={[raw({ display: "grid", gap: "1.25rem", justifyItems: "start" })]}>
								<div mix={[raw({ display: "flex", flexWrap: "wrap", gap: "0.75rem" })]}>
									<SignIn label={t("landing.hero.cta")} />
									<LinkButton href="#how" variant="surface" size="lg">
										{t("landing.hero.secondary")}
									</LinkButton>
								</div>
								<Checks
									horizontal
									items={[
										t("landing.hero.checks.anyFeed"),
										t("landing.hero.checks.opml"),
										t("landing.hero.checks.free"),
									]}
								/>
							</div>
						</LandingHeader.Actions>
					</LandingHero.Header>
					<LandingHero.Media>
						<SegmentedStage
							name="reader-hero-views"
							aria-label={t("landing.hero.views.label")}
							align="start"
						>
							<SegmentedStage.Item value="queue" defaultChecked>
								<SegmentedStage.Label>{t("landing.hero.views.queue")}</SegmentedStage.Label>
								<SegmentedStage.Panel>
									<ReaderWindow
										t={t}
										title={t("nav.reading")}
										path="/reading"
										label={t("landing.hero.views.queueAlt")}
									>
										<QueueView t={t} />
									</ReaderWindow>
								</SegmentedStage.Panel>
							</SegmentedStage.Item>
							<SegmentedStage.Item value="article">
								<SegmentedStage.Label>{t("landing.hero.views.article")}</SegmentedStage.Label>
								<SegmentedStage.Panel>
									<ReaderWindow
										t={t}
										title="Field Notes"
										path="/reading/field-notes/walking-the-same-route"
										label={t("landing.hero.views.articleAlt")}
										active="saved"
									>
										<ArticleView t={t} />
									</ReaderWindow>
								</SegmentedStage.Panel>
							</SegmentedStage.Item>
							<SegmentedStage.Item value="feed">
								<SegmentedStage.Label>{t("landing.hero.views.feed")}</SegmentedStage.Label>
								<SegmentedStage.Panel>
									<ReaderWindow
										t={t}
										title="Harbor Daily"
										path="/reading/harbor-daily"
										label={t("landing.hero.views.feedAlt")}
										active="feed"
									>
										<FeedView t={t} />
									</ReaderWindow>
								</SegmentedStage.Panel>
							</SegmentedStage.Item>
						</SegmentedStage>
					</LandingHero.Media>
				</LandingHero>

				<LandingSection spacing="compact" ruled mix={[viewReveal()]}>
					<StatStrip size="display" variant="gap" align="center">
						{figures.map((item) => (
							<StatStrip.Item key={item.label}>
								<StatStrip.Figure>{item.value}</StatStrip.Figure>
								<StatStrip.Label>{item.label}</StatStrip.Label>
							</StatStrip.Item>
						))}
					</StatStrip>
				</LandingSection>

				<FeatureBand id="how" layout="split" lean="media">
					<FeatureBand.Copy>
						<LandingHeader>
							<LandingHeader.Eyebrow>{t("landing.freshness.eyebrow")}</LandingHeader.Eyebrow>
							<LandingHeader.Title>{t("landing.freshness.title")}</LandingHeader.Title>
							<LandingHeader.Description>
								<Trans
									intl={ctx.intl}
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

				<FeatureBand layout="split" lean="media">
					<FeatureBand.Copy>
						<LandingHeader>
							<LandingHeader.Eyebrow>{t("landing.filters.eyebrow")}</LandingHeader.Eyebrow>
							<LandingHeader.Title>{t("landing.filters.title")}</LandingHeader.Title>
							<LandingHeader.Description>
								<Trans
									intl={ctx.intl}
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

				<LandingSection id="features" mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.features.eyebrow")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.features.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.features.description")}
						</LandingHeader.Description>
					</LandingHeader>
					<Feature.Grid columns={3}>
						{CARD_FEATURES.map((slug) => {
							let key = FEATURE_KEYS[slug];
							let href = routes.marketing.feature.href({ slug });
							let Scene = FEATURE_CARD_SCENES[slug];
							return (
								<Feature key={slug} href={href}>
									<Feature.Media>
										<Scene t={t} />
									</Feature.Media>
									<Feature.Title>{t(`landing.features.cards.${key}.title`)}</Feature.Title>
									<Feature.Description>
										{t(`landing.features.cards.${key}.description`)}
									</Feature.Description>
									<Feature.Action>
										<Feature.Link href={href} data-rmx-prefetch="intent">
											{t("landing.features.more")}
										</Feature.Link>
									</Feature.Action>
								</Feature>
							);
						})}
					</Feature.Grid>
				</LandingSection>

				<LandingSection tone="inverse" inset mix={[viewReveal()]}>
					<LandingHeader layout="center">
						<LandingHeader.Eyebrow>{t("landing.privacy.eyebrow")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.privacy.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.privacy.description")}
						</LandingHeader.Description>
					</LandingHeader>
					<Feature.Grid variant="list" columns={3}>
						{PRIVACY_FACTS.map((fact) => (
							<Feature key={fact.key}>
								<Feature.Icon>{fact.icon}</Feature.Icon>
								<Feature.Title>{t(`landing.privacy.facts.${fact.key}.title`)}</Feature.Title>
								<Feature.Description>
									{t(`landing.privacy.facts.${fact.key}.description`)}
								</Feature.Description>
							</Feature>
						))}
					</Feature.Grid>
				</LandingSection>

				<LandingSection id="plans" mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.plans.eyebrow")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.plans.title")}</LandingHeader.Title>
						<LandingHeader.Description>{t("landing.plans.description")}</LandingHeader.Description>
					</LandingHeader>
					<PlansTable t={t} locale={ctx.locale} />
					<div mix={[raw({ marginBlockStart: "1.5rem" })]}>
						<Checks
							horizontal
							items={[t("landing.plans.notes.grace"), t("landing.plans.notes.nothingDeleted")]}
						/>
					</div>
					<MoreLink
						href={routes.docs.show.href({ slug: "plans" })}
						label={t("landing.plans.notes.more")}
					/>
				</LandingSection>

				<LandingSection tone="tinted" mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.useCases.eyebrow")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.useCases.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.useCases.description")}
						</LandingHeader.Description>
					</LandingHeader>
					<Feature.Grid variant="list" columns={2}>
						{USE_CASE_SLUGS.map((slug) => {
							let href = routes.marketing.useCase.href({ slug });
							return (
								<Feature key={slug} href={href}>
									<Feature.Title>{t(`landing.useCases.cards.${slug}.title`)}</Feature.Title>
									<Feature.Description>
										{t(`landing.useCases.cards.${slug}.description`)}
									</Feature.Description>
									<Feature.Action>
										<Feature.Link href={href} data-rmx-prefetch="intent">
											{t(`landing.nav.useCases.${slug}`)}
										</Feature.Link>
									</Feature.Action>
								</Feature>
							);
						})}
					</Feature.Grid>
					<div
						mix={[
							raw({
								display: "flex",
								flexWrap: "wrap",
								alignItems: "center",
								gap: "0.75rem",
								marginBlockStart: "2.5rem",
							}),
						]}
					>
						<span mix={[raw({ color: "var(--ui-neutral-fg-muted)" })]}>
							{t("landing.useCases.compare")}
						</span>
						{COMPARISON_SLUGS.map((slug) => (
							<LinkButton
								key={slug}
								href={routes.marketing.comparison.href({ slug })}
								variant="surface"
								size="sm"
							>
								{t(`landing.nav.compare.${slug}`)}
							</LinkButton>
						))}
					</div>
				</LandingSection>

				<FaqBand id="faq" columns={2}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.faq.eyebrow")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.faq.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							<Trans
								intl={ctx.intl}
								i18nKey="landing.faq.more"
								components={{ link: <a href={routes.docs.index.href()}>{""}</a> }}
							/>
						</LandingHeader.Description>
					</LandingHeader>
					<FaqBand.Questions>
						{[faqs.slice(0, half), faqs.slice(half)].map((column, index) => (
							<FaqColumn key={index} name="reader-faq" items={column} />
						))}
					</FaqBand.Questions>
				</FaqBand>

				<ClosingCta tone="brand" inset>
					<LandingHeader layout="center">
						<LandingHeader.Title>{t("landing.closing.title")}</LandingHeader.Title>
						<LandingHeader.Description>
							{t("landing.closing.description")}
						</LandingHeader.Description>
						<LandingHeader.Actions>
							<SignIn label={t("landing.hero.cta")} />
						</LandingHeader.Actions>
					</LandingHeader>
				</ClosingCta>
			</MarketingLayout>
		</DocumentLayout>,
	);
});
