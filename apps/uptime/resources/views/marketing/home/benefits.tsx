/**
 * The home page's three reasons to keep reading, stated as checkable product facts: coverage, usage
 * accounting and cost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { CreditCardIcon, LayersIcon, UsersIcon } from "@sdxc/icons";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { PricingCopyValues } from "~/resources/views/marketing/pricing-estimate";

namespace HomeBenefits {
	export interface Props {
		t: Translate;
		/** The pricing model's figures the copy quotes. */
		values: PricingCopyValues;
	}
}

/** Renders the reasons three across. */
export default function HomeBenefits(handle: Handle<HomeBenefits.Props>) {
	return () => {
		let { t, values } = handle.props;
		/**
		 * The three reasons to keep reading, stated as checkable product facts: coverage,
		 * usage accounting, and cost. The cost line interpolates the pricing model's figures.
		 */
		let benefits = (
			[
				{
					key: "everythingIncluded",
					icon: <LayersIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{
					key: "noMonitorMath",
					icon: <UsersIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{
					key: "payForUsage",
					icon: <CreditCardIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
			] as const
		).map((benefit) => ({
			icon: benefit.icon,
			title: t(`landing.benefits.list.${benefit.key}.title`),
			description: t(`landing.benefits.list.${benefit.key}.description`, values),
		}));

		return (
			<LandingSection id="benefits" mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.benefits.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.benefits.title")}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.benefits.description")}</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid variant="list" columns={3}>
					{benefits.map((benefit) => (
						<Feature key={benefit.title}>
							<Feature.Icon>{benefit.icon}</Feature.Icon>
							<Feature.Title>{benefit.title}</Feature.Title>
							<Feature.Description>{benefit.description}</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
