/**
 * The page a sign-in that did not finish ends on, saying what happened and leading back to the
 * home, where signing in starts again.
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
import { fontSize, textAlign, textDecoration } from "@sdxc/u/typography";
import { Heading, Text } from "@sdxc/ui";

import routes from "~/routes/web";

export namespace SignInError {
	export interface Props {
		intl: I18n;
		/** What went wrong, already in the reader's language. */
		message: string;
	}
}

/** Renders the reason over the way back. */
export default function SignInError(handle: Handle<SignInError.Props>) {
	return () => {
		let { intl, message } = handle.props;

		return (
			<main
				mix={[
					vstack({ gap: 3, align: "center", justify: "center" }),
					minBs("100dvh"),
					maxIs("36rem"),
					mi("auto"),
					p(8),
					textAlign("center"),
				]}
			>
				<Heading level={1}>{intl.t("auth.error.title")}</Heading>
				<Text mix={[fontSize("sm"), fg("neutral.muted")]}>{message}</Text>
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
