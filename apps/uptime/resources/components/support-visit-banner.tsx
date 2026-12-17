/**
 * The strip above every page of a support visit: who is using the app, as whom, until when, and
 * the button that ends it. It sits on the document itself, so no page can be shown without it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { Banner, Button } from "@sdxc/ui";

import type { Viewer } from "~/app/http/middleware/auth";
import type { VisitSession } from "~/app/services/support/visit";

import routes from "~/routes/web";

namespace SupportVisitBanner {
	export interface Props {
		intl: I18n;
		locale: string;
		/** The person whose account is being visited. */
		viewer: Viewer;
		visit: VisitSession;
	}
}

/**
 * Renders the strip, which stays in view while the page scrolls. The end time is written in UTC,
 * the one clock the visitor and the person they are helping can both read.
 */
export default function SupportVisitBanner(handle: Handle<SupportVisitBanner.Props>) {
	return () => {
		let { intl, locale, viewer, visit } = handle.props;
		let endsAt = new Intl.DateTimeFormat(locale, {
			hour: "2-digit",
			minute: "2-digit",
			timeZone: "UTC",
			timeZoneName: "short",
		}).format(visit.endsAt);

		return (
			<Banner
				color="warning"
				aria-label={intl.t("support.banner.region")}
				mix={[raw({ position: "sticky", insetBlockStart: "0", zIndex: "50" })]}
			>
				<Banner.Icon />
				<Banner.Message>
					{intl.t("support.banner.message", {
						actor: visit.actor.name,
						person: viewer.email || viewer.name,
						time: endsAt,
					})}
				</Banner.Message>
				<Banner.Action>
					<form method="post" action={routes.logout.action.href()} data-rmx-document="">
						<Button type="submit" size="sm" color="neutral">
							{intl.t("support.banner.end")}
						</Button>
					</form>
				</Banner.Action>
			</Banner>
		);
	};
}
