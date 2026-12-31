/**
 * The page a notification email's unsubscribe link opens: the question first, since a mail
 * scanner follows every link, then what happened, or that the link is not one the app signed.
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
import { Button, Heading, Text } from "@sdxc/ui";

import routes from "~/routes/web";

/** What each state is headed and explained with. */
const COPY = {
	ask: ["unsubscribe.title", "unsubscribe.description"],
	done: ["unsubscribe.doneTitle", "unsubscribe.doneDescription"],
	invalid: ["unsubscribe.invalidTitle", "unsubscribe.invalidDescription"],
} as const;

export namespace Unsubscribe {
	export interface Props {
		intl: I18n;
		/** Whether the page is asking, done, or holding a link this app did not sign. */
		state: keyof typeof COPY;
		/** The signed token to submit, present while the page is still asking. */
		token?: string;
	}
}

/**
 * Renders the state's words over the button that turns the email off, or over the way to the
 * settings where every channel is.
 */
export default function Unsubscribe(handle: Handle<Unsubscribe.Props>) {
	return () => {
		let { intl, state, token } = handle.props;
		let [title, description] = COPY[state];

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
				<Heading level={1}>{intl.t(title)}</Heading>
				<Text mix={[fg("neutral.muted")]}>{intl.t(description)}</Text>
				{token === undefined ? (
					<a
						href={routes.settings.href()}
						mix={[fg("brand"), textDecoration("none"), hover(textDecoration("underline"))]}
					>
						{intl.t("unsubscribe.settings")}
					</a>
				) : (
					<form
						method="post"
						action={routes.unsubscribe.action.href({ token })}
						data-rmx-document=""
					>
						<Button type="submit">{intl.t("unsubscribe.cta")}</Button>
					</form>
				)}
			</main>
		);
	};
}
