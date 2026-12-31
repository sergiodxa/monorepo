/**
 * The MCP page's first screen: what an agent can do with the server, beside the configuration it
 * loads. A teammate gets the way to their keys and a button that copies it.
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
import { AccentText, CodeStage, LandingHeader, LandingHero } from "@sdxc/ui/landing";

import { CopyButton } from "~/resources/components/copy-button";
import AuthCta from "~/resources/components/marketing/auth-cta";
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

namespace McpHero {
	export interface Props {
		isSignedIn: boolean;
		intl: I18n;
	}
}

/** Renders the actions a visitor or a teammate can take now. */
export default function McpHero(handle: Handle<McpHero.Props>) {
	return () => {
		let { intl, isSignedIn } = handle.props;
		let { t } = intl;

		return (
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
					{isSignedIn ? <LandingHeader.Note>{t("mcp.setup.scopesNote")}</LandingHeader.Note> : null}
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
		);
	};
}
