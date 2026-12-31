/**
 * The home page's main capabilities, each a card with a small picture of it at work that opens the
 * page arguing it in full.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import {
	BrowserScene,
	DnsScene,
	FlowScene,
	IntegrationsScene,
	McpScene,
	SslScene,
} from "~/resources/components/marketing/capability-scenes";
import {
	AlertsScene,
	MonitorsScene,
	StatusPageScene,
} from "~/resources/components/marketing/product-scenes";
import routes from "~/routes/web";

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

namespace HomeFeatures {
	export interface Props {
		t: Translate;
	}
}

/** Renders the cards three across. */
export default function HomeFeatures(handle: Handle<HomeFeatures.Props>) {
	return () => {
		let { t } = handle.props;

		return (
			<LandingSection id="features" tone="tinted" mix={[viewReveal()]}>
				<LandingHeader layout="split">
					<LandingHeader.Eyebrow>{t("landing.features.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.features.title")}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.features.description")}</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid columns={3}>
					{homeFeatures(t).map((feature) => (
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
		);
	};
}
