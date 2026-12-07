/**
 * The kinds of notification Notes posts, with the data each carries and its buttons. macOS
 * registers the buttons when a runner first posts or listens, so the catalog is built in the
 * language of the notification about to show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import * as notifications from "@sdxc/desktop/macos/notifications";
import * as s from "remix/data-schema";

/**
 * The catalog with its button titles in `intl`'s language. A saved note carries its id and
 * text, which Remind Me shows again later and Add a Line extends.
 */
export function notificationKinds({ t }: I18n) {
	return notifications.define({
		saved: {
			data: s.object({ note: s.number(), body: s.string() }),
			actions: {
				snooze: { title: t("desktop.snooze"), background: true },
				addLine: {
					title: t("desktop.addLine"),
					background: true,
					reply: { placeholder: t("desktop.replyPlaceholder"), button: t("desktop.replyButton") },
				},
			},
		},
	});
}

/** The catalog's shape, the same in every language. */
export type NotificationKinds = ReturnType<typeof notificationKinds>;
