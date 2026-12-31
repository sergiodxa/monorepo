/**
 * The three kinds of monitor the free week cannot demonstrate, in the app's own icons for them, so
 * the page and the product name the same things the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { ClockIcon, GlobeIcon, NetworkIcon } from "@sdxc/icons";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

namespace TrialMore {
	export interface Props {
		t: Translate;
	}
}

/** Renders the kinds as cards. */
export default function TrialMore(handle: Handle<TrialMore.Props>) {
	return () => {
		let { t } = handle.props;
		let beyondHttp = [
			{
				icon: <NetworkIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
				title: t("page.trial.more.list.tcp.title"),
				description: t("page.trial.more.list.tcp.description"),
			},
			{
				icon: <GlobeIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
				title: t("page.trial.more.list.dns.title"),
				description: t("page.trial.more.list.dns.description"),
			},
			{
				icon: <ClockIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
				title: t("page.trial.more.list.cron.title"),
				description: t("page.trial.more.list.cron.description"),
			},
		];

		return (
			<LandingSection tone="tinted" mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Title>{t("page.trial.more.title")}</LandingHeader.Title>
					<LandingHeader.Description>{t("page.trial.more.description")}</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid columns={3}>
					{beyondHttp.map((point) => (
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
