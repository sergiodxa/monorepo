/**
 * What the app keeps about its readers and what it leaves out, said as three facts its code
 * enforces.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { EyeOffIcon, FileClockIcon, LinkIcon } from "@sdxc/icons";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

/** The privacy band's three facts, each a rule the app's code enforces. */
const PRIVACY_FACTS = [
	{ key: "logs", icon: <EyeOffIcon size={20} strokeWidth={1.5} aria-hidden="true" /> },
	{ key: "links", icon: <LinkIcon size={20} strokeWidth={1.5} aria-hidden="true" /> },
	{ key: "retention", icon: <FileClockIcon size={20} strokeWidth={1.5} aria-hidden="true" /> },
] as const;

export namespace Privacy {
	export interface Props {
		t: LandingTranslate;
	}
}

/** Renders the three facts on the inverse band, so a promise reads apart from the features. */
export default function Privacy(handle: Handle<Privacy.Props>) {
	return () => {
		let { t } = handle.props;

		return (
			<LandingSection tone="inverse" inset mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t("landing.privacy.eyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.privacy.title")}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.privacy.description")}</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid variant="list" columns={3}>
					{PRIVACY_FACTS.map((fact) => (
						<Feature key={fact.key}>
							<Feature.Icon>{fact.icon}</Feature.Icon>
							<Feature.Title>{t(`landing.privacy.facts.${fact.key}.title`)}</Feature.Title>
							<Feature.Description>
								{t(`landing.privacy.facts.${fact.key}.description`)}
							</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
