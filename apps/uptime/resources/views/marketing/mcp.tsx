/**
 * The MCP landing's content: the config an agent's client loads, what an agent can do with it,
 * and the steps from a token to the first question.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import ClosingBand from "~/resources/components/marketing/closing-band";
import McpHero from "~/resources/views/marketing/mcp/hero";
import McpSetup from "~/resources/views/marketing/mcp/setup";
import McpTools from "~/resources/views/marketing/mcp/tools";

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
				<McpHero isSignedIn={isSignedIn} intl={intl} />
				<McpTools t={t} />
				<McpSetup t={t} />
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
