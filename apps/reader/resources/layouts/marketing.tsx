/**
 * The header, footer and art direction every public page wears: the home, each feature,
 * each way of reading and each comparison. A visitor finds the same destinations in the
 * same places on all of them, and the editorial register is set here once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import {
	BellIcon,
	BotIcon,
	CodeIcon,
	FileArchiveIcon,
	FileTextIcon,
	FolderIcon,
	FunnelIcon,
	GraduationCapIcon,
	HeadphonesIcon,
	NewspaperIcon,
	RefreshCwIcon,
	RssIcon,
	SearchIcon,
} from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";
import { Button, DialogDismiss, LinkButton } from "@sdxc/ui";
import { SiteFooter, SiteHeader } from "@sdxc/ui/landing";
import { landingContainer } from "@sdxc/ui/styles";

import type { FeatureSlug, UseCaseSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { COMPARISON_SLUGS, FEATURE_KEYS, FEATURE_SLUGS, USE_CASE_SLUGS } from "~/config/marketing";
import SiteCredit from "~/resources/components/site-credit";
import routes from "~/routes/web";

/**
 * The editorial register: a serif display over the app's own sans body, mono uppercase
 * section labels in the emerald ink like a newspaper's slugs, small square-ish corners and
 * flat surfaces, so the page reads like the quiet thing it sells.
 */
export const MARKETING_TOKENS = {
	"--ui-font-display": "var(--ui-font-serif)",
	"--ui-landing-display-weight": "400",
	"--ui-landing-display-tracking": "-0.02em",
	"--ui-landing-chapter-tracking": "-0.015em",
	"--ui-landing-chapter-leading": "1.1",
	"--ui-landing-eyebrow-font": "var(--ui-font-mono)",
	"--ui-landing-eyebrow-weight": "500",
	"--ui-landing-eyebrow-transform": "uppercase",
	"--ui-landing-eyebrow-tracking": "0.12em",
	"--ui-landing-eyebrow-color": "var(--ui-brand-fg)",
	"--ui-landing-cta-radius": "0.375rem",
	"--ui-button-radius": "0.375rem",
	"--ui-landing-radius-surface": "0.5rem",
	"--ui-landing-radius-frame": "0.625rem",
	"--ui-landing-card-radius-outer": "0.625rem",
	"--ui-landing-card-radius-inner": "0.375rem",
	"--ui-landing-band-radius": "0.75rem",
	"--ui-landing-plan-radius": "0.625rem",
	"--ui-landing-plan-lift": "0 0 #0000",
	"--ui-shadow-float": "none",
} as const;

/** The icon each feature wears in the header's menu. */
const FEATURE_ICONS: Record<FeatureSlug, RemixNode> = {
	freshness: <RefreshCwIcon size={20} aria-hidden="true" />,
	filters: <FunnelIcon size={20} aria-hidden="true" />,
	articles: <FileTextIcon size={20} aria-hidden="true" />,
	search: <SearchIcon size={20} aria-hidden="true" />,
	notifications: <BellIcon size={20} aria-hidden="true" />,
	organize: <FolderIcon size={20} aria-hidden="true" />,
	"your-data": <FileArchiveIcon size={20} aria-hidden="true" />,
	agents: <BotIcon size={20} aria-hidden="true" />,
};

/** The icon each way of reading wears in the header's menu. */
const USE_CASE_ICONS: Record<UseCaseSlug, RemixNode> = {
	news: <NewspaperIcon size={20} aria-hidden="true" />,
	developers: <CodeIcon size={20} aria-hidden="true" />,
	research: <GraduationCapIcon size={20} aria-hidden="true" />,
	podcasts: <HeadphonesIcon size={20} aria-hidden="true" />,
};

namespace MarketingLayout {
	export interface Props {
		t: LandingTranslate;
		/** Whether the visitor is signed in, which turns the sign-in into a way back to reading. */
		isSignedIn: boolean;
		/**
		 * Whether the site footer closes the page; a page drawing its own compact footer, as
		 * the help pages do beside their sidebar, turns it off.
		 * @default true
		 */
		siteFooter?: boolean;
		/**
		 * Whether the header offers the development sign-in beside the real one, which only a
		 * local machine with the switch on answers.
		 * @default false
		 */
		devLogin?: boolean;
		children: RemixNode;
	}
}

/**
 * Renders the sticky header and the footer around `children`. Signing in starts the
 * provider's flow from a `POST`, so the header's action rides the bar's tools and the
 * sheet's own closing content rather than a link-only action.
 */
export default function MarketingLayout(handle: Handle<MarketingLayout.Props>) {
	return () => {
		let { children, devLogin = false, isSignedIn, siteFooter = true, t } = handle.props;

		let featureLinks = FEATURE_SLUGS.map((slug) => ({
			label: t(`landing.nav.features.${FEATURE_KEYS[slug]}`),
			description: t(`landing.nav.descriptions.${FEATURE_KEYS[slug]}`),
			href: routes.marketing.feature.href({ slug }),
			icon: FEATURE_ICONS[slug],
		}));
		let useCaseLinks = USE_CASE_SLUGS.map((slug) => ({
			label: t(`landing.nav.useCases.${slug}`),
			description: t(`landing.nav.descriptions.${slug}`),
			href: routes.marketing.useCase.href({ slug }),
			icon: USE_CASE_ICONS[slug],
		}));
		let comparisonLinks = COMPARISON_SLUGS.map((slug) => ({
			label: t(`landing.nav.compare.${slug}`),
			href: routes.marketing.comparison.href({ slug }),
		}));

		let groups: MenuGroup.Props[] = [
			{
				label: t("landing.nav.features.label"),
				columns: [
					{ title: t("landing.nav.features.reading"), links: featureLinks.slice(0, 4) },
					{ title: t("landing.nav.features.keeping"), links: featureLinks.slice(4) },
				],
			},
			{
				label: t("landing.nav.useCases.label"),
				columns: [{ title: t("landing.nav.useCases.label"), links: useCaseLinks }],
			},
			{
				label: t("landing.nav.compare.label"),
				columns: [{ title: t("landing.nav.compare.label"), links: comparisonLinks }],
			},
		];

		let action = isSignedIn ? (
			<LinkButton href={routes.reading.index.href()} size="sm">
				{t("landing.nav.open")}
			</LinkButton>
		) : (
			<>
				{/**
				 * Beside the real sign-in only on a local machine with the switch on, as the way
				 * into the signed-in app without the identity provider.
				 */}
				{devLogin && (
					<LinkButton href={routes.devLogin.index.href()} size="sm" variant="ghost">
						{t("auth.dev.link")}
					</LinkButton>
				)}
				<SignIn label={t("landing.nav.signIn")} size="sm" />
			</>
		);

		return (
			<div
				data-slot="marketing-layout"
				mix={[
					raw({
						display: "flex",
						flexDirection: "column",
						minBlockSize: "100dvh",
						...MARKETING_TOKENS,
					}),
				]}
			>
				<SiteHeader
					id="site-header"
					prefetch="intent"
					collapseAt="lg"
					navLabel={t("landing.nav.label")}
					menuLabel={t("landing.nav.menu")}
					closeLabel={t("landing.nav.close")}
				>
					<SiteHeader.Brand>
						<BrandLink label={t("app.name")} />
					</SiteHeader.Brand>
					<SiteHeader.Nav>
						{groups.map((group) => (
							<MenuGroup key={group.label} label={group.label} columns={group.columns} />
						))}
						<SiteHeader.Link href={`${routes.home.href()}#plans`}>
							{t("landing.nav.plans")}
						</SiteHeader.Link>
						<SiteHeader.Link href={routes.docs.index.href()}>
							{t("landing.nav.help")}
						</SiteHeader.Link>
					</SiteHeader.Nav>
					<SiteHeader.Actions>
						<SiteHeader.Tools>{action}</SiteHeader.Tools>
					</SiteHeader.Actions>
					<SiteHeader.Sheet>
						<div
							data-slot="marketing-sheet-cta"
							mix={[
								landingContainer(),
								raw({
									display: "grid",
									boxSizing: "border-box",
									inlineSize: "100%",
									paddingBlockStart: "1rem",
									paddingBlockEnd: "max(1rem, env(safe-area-inset-bottom))",
									borderBlockStart: "1px solid var(--ui-landing-hairline)",
								}),
								when(
									"& :is(form, a, button)",
									raw({ inlineSize: "100%", justifyContent: "center" }),
								),
							]}
						>
							{isSignedIn ? (
								<LinkButton href={routes.reading.index.href()}>{t("landing.nav.open")}</LinkButton>
							) : (
								<SignIn label={t("landing.nav.signIn")} />
							)}
						</div>
						<DialogDismiss />
					</SiteHeader.Sheet>
				</SiteHeader>

				<main mix={[raw({ flexGrow: "1" })]}>{children}</main>

				{siteFooter ? (
					<SiteFooter prefetch="intent">
						<SiteFooter.Label>{t("landing.footer.label")}</SiteFooter.Label>
						<SiteFooter.Brand>
							<SiteFooter.Mark>
								<BrandLink label={t("app.name")} />
							</SiteFooter.Mark>
							<SiteFooter.Tagline>{t("landing.footer.tagline")}</SiteFooter.Tagline>
						</SiteFooter.Brand>
						<SiteFooter.Columns>
							<FooterColumn title={t("landing.nav.features.label")} links={featureLinks} />
							<FooterColumn title={t("landing.nav.useCases.label")} links={useCaseLinks} />
							<FooterColumn title={t("landing.nav.compare.label")} links={comparisonLinks} />
							<FooterColumn title={t("landing.nav.help")} links={helpLinks(t)} />
						</SiteFooter.Columns>
						<SiteFooter.Bottom>
							<SiteFooter.Legal>
								<p>
									<SiteCredit t={t} />
								</p>
							</SiteFooter.Legal>
						</SiteFooter.Bottom>
					</SiteFooter>
				) : null}
			</div>
		);
	};
}

/**
 * The footer's help column: the hub, the first two tasks, the plan reference and the door
 * to fixing a problem, which are the pages a visitor deciding whether to sign in reaches for.
 */
function helpLinks(t: LandingTranslate): ChromeLink[] {
	let page = (slug: string) => routes.docs.show.href({ slug });
	return [
		{ label: t("docs.title"), href: routes.docs.index.href() },
		{ label: t("docs.footer.start"), href: page("getting-started") },
		{ label: t("docs.footer.import"), href: page("import-opml") },
		{ label: t("docs.footer.plans"), href: page("plans") },
		{ label: t("docs.footer.fix"), href: page("no-feed-found") },
	];
}

/**
 * One destination the header's menus and the footer's columns share. The description and
 * icon show in a mega panel only; the footer and the phone sheet use the label alone.
 */
interface ChromeLink {
	label: string;
	href: string;
	description?: string;
	icon?: RemixNode;
}

namespace MenuGroup {
	export interface Props {
		label: string;
		columns: { title: string; links: ChromeLink[] }[];
	}
}

/** A header menu whose columns open as a mega panel on the bar and a disclosure in the sheet. */
function MenuGroup(handle: Handle<MenuGroup.Props>) {
	return () => (
		<SiteHeader.Group>
			<SiteHeader.GroupTrigger>{handle.props.label}</SiteHeader.GroupTrigger>
			<SiteHeader.Panel>
				{handle.props.columns.map((column) => (
					<SiteHeader.Column key={column.title}>
						<SiteHeader.ColumnTitle>{column.title}</SiteHeader.ColumnTitle>
						<SiteHeader.ColumnList>
							{column.links.map((link) => (
								<SiteHeader.ColumnLink key={link.href} href={link.href}>
									{link.icon ? (
										<SiteHeader.ColumnLinkIcon>{link.icon}</SiteHeader.ColumnLinkIcon>
									) : null}
									{link.label}
									{link.description ? (
										<SiteHeader.ColumnLinkDescription>
											{link.description}
										</SiteHeader.ColumnLinkDescription>
									) : null}
								</SiteHeader.ColumnLink>
							))}
						</SiteHeader.ColumnList>
					</SiteHeader.Column>
				))}
			</SiteHeader.Panel>
		</SiteHeader.Group>
	);
}

namespace FooterColumn {
	export interface Props {
		title: string;
		links: ChromeLink[];
	}
}

/** A titled column of footer links, labels only. */
function FooterColumn(handle: Handle<FooterColumn.Props>) {
	return () => (
		<SiteFooter.Column>
			<SiteFooter.ColumnTitle>{handle.props.title}</SiteFooter.ColumnTitle>
			<SiteFooter.ColumnList>
				{handle.props.links.map((link) => (
					<SiteFooter.ColumnLink key={link.href} href={link.href}>
						{link.label}
					</SiteFooter.ColumnLink>
				))}
			</SiteFooter.ColumnList>
		</SiteFooter.Column>
	);
}

namespace SignIn {
	export interface Props {
		label: string;
		size?: "sm" | "md" | "lg";
	}
}

/**
 * The sign-in button every page repeats. It is a `POST` because starting the flow writes the
 * login transaction into the session, and a document navigation because the provider's
 * page is a different origin. It is as wide as its form, so it fills a row a link would fill.
 */
export function SignIn(handle: Handle<SignIn.Props>) {
	return () => (
		<form
			method="post"
			action={routes.auth.action.href()}
			data-rmx-document=""
			mix={[raw({ display: "grid" })]}
		>
			<Button type="submit" size={handle.props.size ?? "lg"}>
				{handle.props.label}
			</Button>
		</form>
	);
}

/** The home link: the feed mark in the brand ink beside the wordmark, named by the wordmark. */
function BrandLink(handle: Handle<{ label: string }>) {
	return () => (
		<a
			href={routes.home.href()}
			data-rmx-prefetch="intent"
			mix={[
				raw({
					display: "inline-flex",
					alignItems: "center",
					gap: "0.5rem",
					fontFamily: "var(--ui-font-serif)",
					fontSize: "1.375rem",
					color: "var(--ui-neutral-fg-emphasis)",
					textDecoration: "none",
				}),
			]}
		>
			<span
				aria-hidden="true"
				mix={[
					raw({
						display: "inline-grid",
						placeItems: "center",
						inlineSize: "1.75rem",
						blockSize: "1.75rem",
						borderRadius: "0.375rem",
						backgroundColor: "var(--ui-brand-bg-solid)",
						color: "var(--ui-brand-fg-on-solid)",
					}),
				]}
			>
				<RssIcon size={16} strokeWidth={2} />
			</span>
			{handle.props.label}
		</a>
	);
}
