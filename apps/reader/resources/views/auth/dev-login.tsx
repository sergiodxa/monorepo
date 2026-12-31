/**
 * The sign-in a local machine offers in place of the identity provider, naming the one reader
 * it signs in as.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { maxIs, mi, minBs, p } from "@sdxc/u/size";
import { textAlign } from "@sdxc/u/typography";
import { Button, Heading, Text } from "@sdxc/ui";

import routes from "~/routes/web";

export namespace DevLogin {
	export interface Props {
		intl: I18n;
		/** The reader the button signs in as. */
		person: { name: string; email: string };
	}
}

/** Renders who the button signs in as, over the button. */
export default function DevLogin(handle: Handle<DevLogin.Props>) {
	return () => {
		let { intl, person } = handle.props;

		return (
			<main
				mix={[
					vstack({ gap: 4, align: "center", justify: "center" }),
					minBs("100dvh"),
					maxIs("36rem"),
					mi("auto"),
					p(8),
					textAlign("center"),
				]}
			>
				<Heading level={1}>{intl.t("auth.dev.title")}</Heading>
				<Text mix={[fg("neutral.muted")]}>
					{intl.t("auth.dev.description", {
						name: person.name,
						email: person.email,
					})}
				</Text>
				<form method="post" action={routes.devLogin.action.href()} data-rmx-document="">
					<Button type="submit">{intl.t("auth.dev.cta")}</Button>
				</form>
			</main>
		);
	};
}
