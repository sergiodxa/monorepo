/**
 * The last band of every public page: its closing line and the button that signs a visitor in,
 * on the brand's color so the page ends on the one thing left to do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { SignIn } from "~/resources/layouts/marketing";
import routes from "~/routes/web";

export namespace ClosingSection {
	export interface Props {
		t: LandingTranslate;
		title: string;
		/** What the sign-in button says. */
		action: string;
		/**
		 * Whether the visitor is signed in, which turns the sign-in into a way back to reading.
		 * @default false
		 */
		isSignedIn?: boolean;
	}
}

/** Renders the band around the page's own closing line. */
export default function ClosingSection(handle: Handle<ClosingSection.Props>) {
	return () => {
		let { action, isSignedIn = false, t, title } = handle.props;

		return (
			<ClosingCta tone="brand" inset>
				<LandingHeader layout="center">
					<LandingHeader.Title>{title}</LandingHeader.Title>
					{!isSignedIn && (
						<LandingHeader.Description>
							{t("landing.closing.description")}
						</LandingHeader.Description>
					)}
					<LandingHeader.Actions>
						{isSignedIn ? (
							<LinkButton href={routes.reading.index.href()} size="lg">
								{t("landing.nav.open")}
							</LinkButton>
						) : (
							<SignIn label={action} />
						)}
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
		);
	};
}
