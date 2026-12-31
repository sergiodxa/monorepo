/**
 * The question before signing out, so a link followed by a prefetch or a mail scanner ends
 * nobody's session.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { maxIs, mi, minBs, p } from "@sdxc/u/size";
import { textAlign } from "@sdxc/u/typography";
import { Button, Heading } from "@sdxc/ui";

import routes from "~/routes/web";

export namespace Logout {
	export interface Props {
		intl: I18n;
	}
}

/** Renders the button that signs out, which posts and reloads the whole document. */
export default function Logout(handle: Handle<Logout.Props>) {
	return () => {
		let { intl } = handle.props;

		return (
			<main
				mix={[
					vstack({ gap: 6, align: "center", justify: "center" }),
					minBs("100dvh"),
					maxIs("36rem"),
					mi("auto"),
					p(8),
					textAlign("center"),
				]}
			>
				<Heading level={1}>{intl.t("logout.title")}</Heading>
				<form method="post" action={routes.logout.action.href()} data-rmx-document="">
					<Button type="submit">{intl.t("logout.cta")}</Button>
				</form>
			</main>
		);
	};
}
