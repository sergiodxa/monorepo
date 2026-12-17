/**
 * What the sidebar around every signed-in page needs beyond the area's own links: who is
 * signed in, whether this browser left it collapsed, and the names of its controls. Both
 * areas read it here, so a person sees the same frame in each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readAppShellCookie } from "@sdxc/ui/app/app-shell";

import type { AppContext } from "~/app/initializers/router";
import type { AreaLayout } from "~/resources/layouts/area";

import { getPortal } from "~/app/http/middleware/session";
import { personLetter } from "~/app/services/person-letter";
import { ownPictureSrc } from "~/app/services/picture-url";
import { currentPortal } from "~/app/services/portal";

/**
 * Reads the signed-in person and the sidebar's state off the request.
 *
 * @param ctx - A request past `requireSubject`, which is what publishes the person.
 */
export function areaShell(ctx: AppContext): AreaLayout.Shell {
	let portal = currentPortal(getPortal(), Date.now());
	return {
		back: portal && {
			label: ctx.intl.t("shell.back", { app: portal.appName }),
			href: portal.returnTo,
		},
		collapsed: readAppShellCookie(ctx.request.headers.get("Cookie")),
		viewer: {
			name: ctx.subject.display_name,
			email: ctx.subject.email_address,
			avatar: ownPictureSrc(ctx.subject),
			letter: personLetter(ctx.subject),
		},
		skip: ctx.intl.t("shell.skip"),
		open: ctx.intl.t("shell.open"),
		close: ctx.intl.t("shell.close"),
		collapse: ctx.intl.t("shell.collapse"),
		menu: ctx.intl.t("shell.menu", { name: ctx.subject.display_name }),
		logout: ctx.intl.t("shell.logout"),
		legal: {
			label: ctx.intl.t("legal.label"),
			privacy: ctx.intl.t("legal.privacy"),
			terms: ctx.intl.t("legal.terms"),
		},
	};
}
