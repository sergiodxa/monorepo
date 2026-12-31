/**
 * What the server's tools reach and how a key limits them, beside the page that makes the key.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { CheckList, CheckRow, FeatureBand, LandingHeader } from "@sdxc/ui/landing";

import ProductMockup from "~/resources/components/marketing/product-mockups";

namespace McpTools {
	export interface Props {
		t: Translate;
	}
}

/** Renders the band with the API keys screen. */
export default function McpTools(handle: Handle<McpTools.Props>) {
	return () => {
		let { t } = handle.props;

		return (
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
		);
	};
}
