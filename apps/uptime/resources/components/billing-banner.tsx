/**
 * The billing problem strip a signed-in screen hands its shell as `banner`: shown while checks
 * are paused because the owner's payment failed, or because they have no subscription. The
 * owner gets the one fixing action; everyone else learns who can fix it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";
import type { getContext as GetContext } from "remix/middleware/async-context";

import { Banner, LinkButton } from "@sdxc/ui";

import type { BillingProblem } from "~/app/services/billing-problem";

import routes from "~/routes/web";

namespace BillingBanner {
	export interface Props {
		intl: ReturnType<typeof GetContext>["intl"];
		/** What paused the checks, which picks the wording and the action. */
		problem: BillingProblem;
		teamSlug: string;
		/** Whether the viewer owns the team, the only person who can update its payment method. */
		isOwner: boolean;
	}
}

/** The wording for each problem: what the owner reads, what a member reads, and the action. */
const COPY = {
	past_due: {
		owner: "page.billing.banner.owner",
		member: "page.billing.banner.member",
		cta: "page.billing.banner.cta",
	},
	unsubscribed: {
		owner: "page.billing.banner.unsubscribed.owner",
		member: "page.billing.banner.unsubscribed.member",
		cta: "page.billing.banner.unsubscribed.cta",
	},
} as const;

/**
 * Renders the strip. It carries no dismiss, since it stays until checks can run again; the
 * owner's action opens hosted billing as a document navigation, leaving the app.
 */
export default function BillingBanner(handle: Handle<BillingBanner.Props>) {
	return () => {
		let { intl, problem, teamSlug, isOwner } = handle.props;

		let copy = COPY[problem];

		return (
			<Banner
				color={problem === "past_due" ? "danger" : "warning"}
				aria-label={intl.t("page.billing.banner.region")}
			>
				<Banner.Icon />
				<Banner.Message>{intl.t(isOwner ? copy.owner : copy.member)}</Banner.Message>
				{isOwner ? (
					<Banner.Action>
						<LinkButton
							href={routes.app.team.checkout.href({ team: teamSlug })}
							data-rmx-document=""
							size="sm"
						>
							{intl.t(copy.cta)}
						</LinkButton>
					</Banner.Action>
				) : null}
			</Banner>
		);
	};
}
