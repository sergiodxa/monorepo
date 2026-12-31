/**
 * The MCP landing's content: the config an agent's client loads, what an agent can do with it,
 * and the steps from a token to the first question.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { IntlProvider } from "@sdxc/i18n/ui";
import { ArrowRightIcon } from "@sdxc/icons";
import { flexWrap, gap, inlineFlex, items } from "@sdxc/u/layout";
import { LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import {
	AccentText,
	CheckList,
	CheckRow,
	CodeStage,
	FeatureBand,
	LandingHeader,
	LandingHero,
	StepList,
} from "@sdxc/ui/landing";

import { CopyButton } from "~/resources/components/copy-button";
import AuthCta from "~/resources/components/marketing/auth-cta";
import ClosingBand from "~/resources/components/marketing/closing-band";
import ProductMockup from "~/resources/components/marketing/product-mockups";
import routes from "~/routes/web";

/**
 * The mcp-bridge stdio config a visitor pastes into their agent. URL and auth header are the
 * product contract agents copy verbatim, so keep them literal rather than deriving them from
 * the request host or env at render time.
 */
const MCP_BRIDGE_CONFIG = {
	command: "npx",
	args: [
		"-y",
		"@sdxc/mcp@latest",
		"https://uptime.sergiodxa.com/mcp",
		"--header",
		"Authorization:Bearer ${UPTIME_MCP_TOKEN}",
	],
} as const;

/** Pretty-printed config JSON for the setup snippet. */
const MCP_BRIDGE_CONFIG_JSON = `${JSON.stringify(MCP_BRIDGE_CONFIG, null, 2)}\n`;

/** The connection steps, each a `mcp.setup.stepTitles.*` title over its `mcp.setup.steps.*` line. */
const SETUP_STEPS = ["token", "scopes", "configure", "ask"] as const;

namespace McpView {
	export interface Props {
		isSignedIn: boolean;
		intl: I18n;
	}
}

/**
 * Renders the page for a visitor or, with the copy button and the way to the dashboard in the
 * hero, for a teammate who can act on it now.
 */
export default function McpView(handle: Handle<McpView.Props>) {
	return () => {
		let { intl, isSignedIn } = handle.props;
		let { t } = intl;

		return (
			<>
				{" "}
				<LandingHero layout="split" tone="tinted" entrance>
					<LandingHero.Header>
						<LandingHeader.Eyebrow variant="pill">{t("mcp.protocol.badge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>
							{t("mcp.hero.title")} <AccentText>{t("mcp.hero.highlight")}</AccentText>
						</LandingHeader.Title>
						<LandingHeader.Description>{t("mcp.hero.description")}</LandingHeader.Description>
						<LandingHeader.Actions>
							<div mix={[inlineFlex(), flexWrap(), items("center"), gap(3)]}>
								{isSignedIn ? (
									<>
										<LinkButton href={routes.app.index.href()} color="brand" size="lg">
											{t("mcp.setup.openKeys")}
											<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />
										</LinkButton>
										<IntlProvider intl={intl}>
											<CopyButton value={MCP_BRIDGE_CONFIG_JSON} label={t("mcp.setup.copy")} />
										</IntlProvider>
									</>
								) : (
									<AuthCta
										isSignedIn={false}
										startLabel={t("mcp.hero.ctaOut")}
										dashboardLabel={t("landing.header.nav.cta.in")}
										icon={<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />}
									/>
								)}
							</div>
						</LandingHeader.Actions>
						{isSignedIn ? (
							<LandingHeader.Note>{t("mcp.setup.scopesNote")}</LandingHeader.Note>
						) : null}
					</LandingHero.Header>
					<LandingHero.Media>
						<CodeStage variant="code" name="uptime-mcp-config">
							<CodeStage.Header>
								<CodeStage.Tabs>
									<CodeStage.Tab value="mcp" defaultChecked>
										mcp.json
									</CodeStage.Tab>
								</CodeStage.Tabs>
							</CodeStage.Header>
							<CodeStage.Panels>
								<CodeStage.Panel value="mcp" language="json">
									{MCP_BRIDGE_CONFIG_JSON}
								</CodeStage.Panel>
							</CodeStage.Panels>
						</CodeStage>
					</LandingHero.Media>
				</LandingHero>
				<FeatureBand id="tools" layout="split" lean="media" mix={[viewReveal()]}>
					<FeatureBand.Copy>
						<LandingHeader>
							<LandingHeader.Eyebrow>{t("mcp.tools.badge")}</LandingHeader.Eyebrow>
							<LandingHeader.Title>{t("mcp.tools.title")}</LandingHeader.Title>
							<LandingHeader.Description>{t("mcp.tools.description")}</LandingHeader.Description>
						</LandingHeader>
						<CheckList>
							<CheckRow>{t("mcp.tools.api")}</CheckRow>
							<CheckRow>{t("mcp.tools.scopes")}</CheckRow>
							<CheckRow>{t("mcp.tools.remote")}</CheckRow>
						</CheckList>
					</FeatureBand.Copy>
					<FeatureBand.Media>
						<ProductMockup area="api-keys" t={t} />
					</FeatureBand.Media>
				</FeatureBand>
				<FeatureBand id="setup" layout="steps" tone="tinted" mix={[viewReveal()]}>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("mcp.setup.badge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("mcp.setup.heading")}</LandingHeader.Title>
						<LandingHeader.Description>{t("mcp.setup.lead")}</LandingHeader.Description>
					</LandingHeader>
					<FeatureBand.Body>
						{SETUP_STEPS.map((step) => (
							<StepList.Item key={step}>
								<StepList.Title>{t(`mcp.setup.stepTitles.${step}`)}</StepList.Title>
								<StepList.Body>{t(`mcp.setup.steps.${step}`)}</StepList.Body>
							</StepList.Item>
						))}
					</FeatureBand.Body>
				</FeatureBand>
				<ClosingBand
					id="start"
					isSignedIn={isSignedIn}
					title={t("mcp.finalCta.title")}
					description={isSignedIn ? undefined : t("mcp.finalCta.body")}
					startLabel={t("mcp.finalCta.cta")}
					dashboardLabel={t("landing.header.nav.cta.in")}
				/>
			</>
		);
	};
}
