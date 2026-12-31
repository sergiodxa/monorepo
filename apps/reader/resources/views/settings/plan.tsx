/**
 * What the reader is on, what it allows, and where they stand against it, with the ways to
 * move up a plan or manage the one they pay for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Alert, LinkButton } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app/settings-section";

import type { UserStore } from "~/app/models/user-store";
import type { Tier } from "~/app/services/entitlement";

import { overBy, TIERS, tierRank } from "~/app/services/entitlement";
import { SETTINGS_ANCHORS, SettingsNote } from "~/resources/components/settings-area";
import routes from "~/routes/web";

/**
 * The tiers a reader can move up to from where they are, which is what the panel offers a
 * button for. A reader on the top tier is offered nothing, and the manage link is what
 * they have instead.
 *
 * @param tier - The tier the reader is on.
 */
function upgradesFrom(tier: Tier): Tier[] {
	return TIERS.filter((offered) => tierRank(offered) > tierRank(tier));
}

export namespace PlanSection {
	export interface Props {
		intl: I18n;
		/** What the reader's plan allows, and where they stand against it. */
		entitlement: UserStore.Entitlement;
		/** Whether the payment platform just failed to open the page a button asked for. */
		billingFailed: boolean;
	}
}

/**
 * Renders the plan. It leads the settings because it is the one section whose numbers can be
 * refusing something right now.
 */
export default function PlanSection(handle: Handle<PlanSection.Props>) {
	return () => {
		let { billingFailed, entitlement, intl } = handle.props;

		/**
		 * Plan changes sit on the section title the way every other settings card puts its
		 * one-shot actions: the title row already centres them, so they never fight the Usage
		 * text for a shared baseline.
		 */
		let planActions = (
			<>
				{upgradesFrom(entitlement.tier).map((offered) => (
					<LinkButton
						key={offered}
						href={routes.billing.checkout.href({ plan: offered })}
						data-rmx-document=""
						color="brand"
						size="sm"
					>
						{intl.t("settings.plan.upgrade", {
							plan: intl.t(`settings.plan.names.${offered}`),
						})}
					</LinkButton>
				))}

				{/**
				 * Offered only to a reader the platform holds a record for, since there is no
				 * page to open for somebody who has never bought anything.
				 */}
				{entitlement.tier !== "free" && (
					<LinkButton
						href={routes.billing.portal.href()}
						data-rmx-document=""
						size="sm"
						color="neutral"
						variant="outline"
					>
						{intl.t("settings.plan.manage")}
					</LinkButton>
				)}
			</>
		);

		return (
			<SettingsSection id={SETTINGS_ANCHORS.plan} save="none">
				<SettingsSection.Header>
					<SettingsSection.Title>{intl.t("settings.plan.legend")}</SettingsSection.Title>
					<SettingsSection.Actions>{planActions}</SettingsSection.Actions>
					<SettingsSection.Description>
						{[
							intl.t("settings.plan.current", {
								plan: intl.t(`settings.plan.names.${entitlement.tier}`),
							}),
							intl.t("settings.plan.allowance", {
								feeds: entitlement.limits.feeds,
								saved: entitlement.limits.saved,
								posts: entitlement.limits.posts,
							}),
							intl.t("settings.plan.history"),
							intl.t("settings.plan.includes"),
						].join(" ")}
					</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Card>
					{/**
					 * A failed card, said on the day it fails and not acted on. Nothing has changed,
					 * and the way out is the platform's own page rather than anything on this one.
					 */}
					{entitlement.graceUntil !== null && (
						<SettingsNote color="warning">
							<Alert.Description>{intl.t("settings.plan.lapsed")}</Alert.Description>
						</SettingsNote>
					)}

					{/**
					 * Every limit the reader is over, one sentence each, each naming the two ways out
					 * and neither of them a deletion this app would perform. There is no countdown,
					 * because nothing is going to be deleted.
					 */}
					{entitlement.over.length > 0 && (
						<SettingsNote color="warning">
							<Alert.Description>{intl.t("settings.plan.over.description")}</Alert.Description>

							{entitlement.over.map((refusal) => (
								<Alert.Description key={refusal.limit}>
									{intl.t(`settings.plan.over.${refusal.limit}`, {
										count: overBy(refusal),
									})}
								</Alert.Description>
							))}
						</SettingsNote>
					)}

					{/**
					 * The platform could not open a hosted page. Said here, beside the buttons that
					 * asked for it, so a failure is visible rather than a silent return to this panel.
					 */}
					{billingFailed && (
						<SettingsNote color="danger">
							<Alert.Description>{intl.t("settings.plan.billingFailed")}</Alert.Description>
						</SettingsNote>
					)}

					{/**
					 * Where the reader stands against the plan's numbers — said on its own, because the
					 * offer to move up already sits on the section title.
					 */}
					<SettingsSection.Row layout="stacked">
						<SettingsSection.Label>{intl.t("settings.plan.usageLabel")}</SettingsSection.Label>
						<SettingsSection.Help>
							{intl.t("settings.plan.usage", {
								feeds: entitlement.feeds,
								saved: entitlement.saved,
							})}
						</SettingsSection.Help>
					</SettingsSection.Row>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
