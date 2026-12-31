/**
 * What the billing page shows when it cannot send the reader on to the hosted billing pages: they
 * do not own the team, or the billing platform opened no page, which a retry may fix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { LinkButton } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";

import routes from "~/routes/web";

export namespace BillingNotice {
	/** Why the reader stays here: only the owner manages billing, or no hosted page opened. */
	export type Kind = "permission" | "error";

	export interface Props {
		kind: Kind;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders an empty state typed by its cause, with a retry for a platform failure. */
export default function BillingNotice(handle: Handle<BillingNotice.Props>) {
	return () => {
		let { kind, team, intl } = handle.props;
		return (
			<Empty kind={kind}>
				<Empty.Description>
					{kind === "error" ? intl.t("page.billing.unavailable") : intl.t("page.billing.ownerOnly")}
				</Empty.Description>
				{kind === "error" && (
					<Empty.Action>
						<LinkButton
							href={routes.app.team.checkout.href({ team: team.slug })}
							data-rmx-document=""
							variant="outline"
						>
							{intl.t("page.billing.retry")}
						</LinkButton>
					</Empty.Action>
				)}
			</Empty>
		);
	};
}
