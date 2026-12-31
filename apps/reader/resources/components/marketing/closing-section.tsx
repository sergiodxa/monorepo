/**
 * The last band of every public page: its closing line and the button that signs a visitor in,
 * on the brand's color so the page ends on the one thing left to do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { SignIn } from "~/resources/layouts/marketing";

export namespace ClosingSection {
	export interface Props {
		t: LandingTranslate;
		title: string;
		/** What the sign-in button says. */
		action: string;
	}
}

/** Renders the band around the page's own closing line. */
export default function ClosingSection(handle: Handle<ClosingSection.Props>) {
	return () => {
		let { action, t, title } = handle.props;

		return (
			<ClosingCta tone="brand" inset>
				<LandingHeader layout="center">
					<LandingHeader.Title>{title}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.closing.description")}</LandingHeader.Description>
					<LandingHeader.Actions>
						<SignIn label={action} />
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
		);
	};
}
