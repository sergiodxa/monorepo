/**
 * The smaller capabilities the home page lists after the main ones, two rows of three.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import {
	CirclePauseIcon,
	ClockIcon,
	CodeIcon,
	FileTextIcon,
	RefreshCwIcon,
	TimerIcon,
} from "@sdxc/icons";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

namespace HomeCapabilities {
	export interface Props {
		t: Translate;
	}
}

/** Renders the plain list, one icon each. */
export default function HomeCapabilities(handle: Handle<HomeCapabilities.Props>) {
	return () => {
		let { t } = handle.props;
		/**
		 * Six of the smaller capabilities, two rows of three. API access is argued by the API
		 * and MCP band above, so it is not repeated here.
		 */
		let capabilities = (
			[
				{
					key: "maintenanceWindows",
					icon: <CirclePauseIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{
					key: "contentMonitoring",
					icon: <FileTextIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{
					key: "recoveryAlerts",
					icon: <RefreshCwIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{
					key: "alertCooldowns",
					icon: <TimerIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
				{ key: "customHeaders", icon: <CodeIcon size={20} strokeWidth={1.5} aria-hidden="true" /> },
				{
					key: "cronMonitoring",
					icon: <ClockIcon size={20} strokeWidth={1.5} aria-hidden="true" />,
				},
			] as const
		).map((feature) => ({
			icon: feature.icon,
			title: t(`landing.completeFeatureSet.list.${feature.key}.title`),
			description: t(`landing.completeFeatureSet.list.${feature.key}.description`),
		}));

		return (
			<LandingSection mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.completeFeatureSet.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.completeFeatureSet.title")}</LandingHeader.Title>
					<LandingHeader.Description>
						{t("landing.completeFeatureSet.description")}
					</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid variant="list" columns={3}>
					{capabilities.map((capability) => (
						<Feature key={capability.title}>
							<Feature.Icon>{capability.icon}</Feature.Icon>
							<Feature.Title>{capability.title}</Feature.Title>
							<Feature.Description>{capability.description}</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
