/**
 * The home page's band for people who work from code or an agent: what the API and the MCP server
 * cover, beside the request and the configuration they paste.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import { CheckList, CheckRow, CodeStage, FeatureBand, LandingHeader } from "@sdxc/ui/landing";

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

namespace HomeAgents {
	export interface Props {
		t: Translate;
	}
}

/** Renders the band with both samples in tabs. */
export default function HomeAgents(handle: Handle<HomeAgents.Props>) {
	return () => {
		let { t } = handle.props;

		return (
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
		);
	};
}
