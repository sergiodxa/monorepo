/**
 * What the free week adds to a single check, for a visitor who has just seen one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { BellIcon, ClockIcon, CreditCardIcon, MailIcon } from "@sdxc/icons";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { FREE_TRIAL_DAYS } from "~/config/pricing";

namespace TrialBenefits {
	export interface Props {
		t: Translate;
	}
}

/** Renders the reasons two across. */
export default function TrialBenefits(handle: Handle<TrialBenefits.Props>) {
	return () => {
		let { t } = handle.props;
		let days = FREE_TRIAL_DAYS;
		let benefits = [
			{
				icon: <ClockIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
				title: t("page.trial.benefits.list.hourly.title"),
				description: t("page.trial.benefits.list.hourly.description", { days }),
			},
			{
				icon: <BellIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
				title: t("page.trial.benefits.list.changes.title"),
				description: t("page.trial.benefits.list.changes.description"),
			},
			{
				icon: <MailIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
				title: t("page.trial.benefits.list.digest.title"),
				description: t("page.trial.benefits.list.digest.description", { days }),
			},
			{
				icon: <CreditCardIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
				title: t("page.trial.benefits.list.noAccount.title"),
				description: t("page.trial.benefits.list.noAccount.description"),
			},
		];

		return (
			<LandingSection mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Title>{t("page.trial.benefits.title")}</LandingHeader.Title>
					<LandingHeader.Description>
						{t("page.trial.benefits.description", { days })}
					</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid variant="list" columns={2}>
					{benefits.map((point) => (
						<Feature key={point.title}>
							<Feature.Icon tone="brand">{point.icon}</Feature.Icon>
							<Feature.Title>{point.title}</Feature.Title>
							<Feature.Description>{point.description}</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
