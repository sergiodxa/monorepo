/**
 * A token just minted, on the one page that ever shows it: the value itself, the address it is
 * used at, and the way back to the settings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, gap, items, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Alert, Description, LinkButton } from "@sdxc/ui";

import { SettingsCode } from "~/resources/components/settings-area";
import routes from "~/routes/web";

namespace MintedToken {
	export interface Props {
		intl: I18n;
		/** The token in full, which nothing stores and no other page can show. */
		token: string;
		/** The address an agent connects to. */
		endpoint: string;
	}
}

/** Renders the token and says it is shown once. */
export default function MintedToken(handle: Handle<MintedToken.Props>) {
	return () => {
		let { endpoint, intl, token } = handle.props;

		return (
			<section mix={[vstack({ gap: 4, align: "stretch" })]}>
				<Description>{intl.t("agent.minted.description")}</Description>

				<Alert color="warning">
					<Alert.Content>
						<Alert.Description>{intl.t("agent.minted.once")}</Alert.Description>
					</Alert.Content>
				</Alert>

				{/**
				 * The value itself, selected whole by one click. There is no copy button,
				 * because a button that copies needs script and the value has to be reachable
				 * without it. The address sits under it, since a client needs both.
				 */}
				<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
					<h2 mix={[m(0), text("sm"), weight("medium"), fg("neutral.emphasis")]}>
						{intl.t("agent.minted.token")}
					</h2>
					<SettingsCode>{token}</SettingsCode>
				</div>

				<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
					<h2 mix={[m(0), text("sm"), weight("medium"), fg("neutral.emphasis")]}>
						{intl.t("agent.address")}
					</h2>
					<SettingsCode>{endpoint}</SettingsCode>
				</div>

				<div mix={[flex(), gap(2), items("center")]}>
					<LinkButton href={routes.settings.href()} color="neutral" variant="outline">
						{intl.t("agent.minted.back")}
					</LinkButton>
				</div>
			</section>
		);
	};
}
