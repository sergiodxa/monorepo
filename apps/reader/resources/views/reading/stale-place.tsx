/**
 * What a list of posts says when the place a reader asked for is gone, which happens once the
 * cursor in an old address no longer decodes. Every list of posts pages the same way, so they
 * all say it with this.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Alert, LinkButton } from "@sdxc/ui";

import { pageNote } from "~/resources/layouts/app";

namespace StalePlace {
	export interface Props {
		intl: I18n;
		/** Where the newest page of the list is. */
		href: string;
	}
}

/**
 * Said where a reader's place in a list is gone: the list starts over from its newest page,
 * and the button leads there.
 */
export default function StalePlace(handle: Handle<StalePlace.Props>) {
	return () => {
		let { href, intl } = handle.props;

		return (
			<Alert color="warning" mix={pageNote()}>
				<Alert.Description>{intl.t("timeline.badCursor")}</Alert.Description>
				<Alert.Action>
					<LinkButton href={href} color="neutral" variant="outline" size="sm">
						{intl.t("timeline.restart")}
					</LinkButton>
				</Alert.Action>
			</Alert>
		);
	};
}
