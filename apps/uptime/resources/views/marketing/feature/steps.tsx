/**
 * How a feature is set up, beside the moment its steps lead to: a product scene, the next screen or
 * the code a reader pastes, so the band never repeats the picture in the hero.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { CodeStage, FeatureBand, LandingHeader, StepList } from "@sdxc/ui/landing";

import type { FeatureSlug, MarketingContent } from "~/resources/content/marketing";

import { IntegrationsScene, SslScene } from "~/resources/components/marketing/capability-scenes";
import FlowRunsTicker from "~/resources/components/marketing/flow-runs-ticker";
import ProductMockup from "~/resources/components/marketing/product-mockups";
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

namespace FeatureSteps {
	export interface Props {
		slug: FeatureSlug;
		content: MarketingContent.Page;
		t: Translate;
	}
}

/** Renders the steps as a timeline with their companion beside them. */
export default function FeatureSteps(handle: Handle<FeatureSteps.Props>) {
	return () => {
		let { content, slug, t } = handle.props;
		let steps = content.steps.map((step) => (
			<StepList.Item key={step.title}>
				<StepList.Title>{step.title}</StepList.Title>
				<StepList.Body>{step.description}</StepList.Body>
			</StepList.Item>
		));

		return (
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
				<FeatureBand.Media>{featureCompanion(slug, t)}</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
