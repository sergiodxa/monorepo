/**
 * What an address that names nothing in the app shows: that there is no page there, and the
 * way back to the home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { maxIs, mi, minBs, p } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { textAlign, textDecoration } from "@sdxc/u/typography";
import { Heading, Text } from "@sdxc/ui";

import routes from "~/routes/web";

export namespace PageNotFound {
	export interface Props {
		intl: I18n;
	}
}

/** Renders the message over the link home. */
export default function PageNotFound(handle: Handle<PageNotFound.Props>) {
	return () => {
		let { intl } = handle.props;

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
				<Heading level={1}>{intl.t("notFound.title")}</Heading>
				<Text mix={[fg("neutral.muted")]}>{intl.t("notFound.description")}</Text>
				<a
					href={routes.home.href()}
					mix={[fg("brand"), textDecoration("none"), hover(textDecoration("underline"))]}
				>
					{intl.t("notFound.goBackHome")}
				</a>
			</main>
		);
	};
}
