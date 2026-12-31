/**
 * What an assistant finds at this app's address for agents, and how a person points one at it:
 * the address, the three steps that connect one, and the way in for a client with a token.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { borderEdge, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, pbs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Description, LinkButton } from "@sdxc/ui";

import { SettingsCode } from "~/resources/components/settings-area";
import { NEW_TOKEN_ANCHOR } from "~/resources/views/settings/tokens";
import routes from "~/routes/web";

/** The three things the page says about connecting, each one sentence in the dictionary. */
const STEPS = ["add", "allow", "ask"] as const;

namespace AgentsPage {
	export interface Props {
		intl: I18n;
		/** The address an agent connects to. */
		endpoint: string;
	}
}

/** Renders the address and the ways to connect to it. */
export default function AgentsPage(handle: Handle<AgentsPage.Props>) {
	return () => {
		let { endpoint, intl } = handle.props;

		return (
			<>
				<section mix={[vstack({ gap: 3, align: "stretch" })]}>
					<Description>{intl.t("agent.page.description")}</Description>

					<SettingsCode>{endpoint}</SettingsCode>

					<ol
						mix={[
							m(0),
							vstack({ gap: 2 }),
							raw({ listStyleType: "decimal", paddingInlineStart: "1.25rem" }),
						]}
					>
						{STEPS.map((step) => (
							<li key={step} mix={[text("sm"), fg("neutral")]}>
								{intl.t(`agent.page.steps.${step}`)}
							</li>
						))}
					</ol>
				</section>

				{/**
				 * The way in for a client that cannot open a sign-in, stated where somebody meets
				 * it: the same address takes a token they mint in their settings.
				 */}
				<section
					mix={[
						vstack({ gap: 3, align: "stretch" }),
						pbs(6),
						borderEdge("block-start", { color: "neutral.border", width: 1 }),
					]}
				>
					{/** Level 2, since the layout's own page heading is the document's only `h1`. */}
					<h2 mix={[m(0), text("sm"), weight("medium"), fg("neutral.emphasis")]}>
						{intl.t("agent.page.clients.legend")}
					</h2>

					<Description>{intl.t("agent.page.clients.description")}</Description>

					<div>
						<LinkButton
							href={`${routes.settings.href()}#${NEW_TOKEN_ANCHOR}`}
							color="neutral"
							variant="outline"
						>
							{intl.t("agent.page.clients.tokens")}
						</LinkButton>
					</div>
				</section>
			</>
		);
	};
}
