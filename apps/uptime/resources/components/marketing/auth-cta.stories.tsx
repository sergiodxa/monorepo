/**
 * Stories for the call to action that signs a visitor in or takes a teammate to the dashboard,
 * in each size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { ArrowRightIcon } from "@sdxc/icons";

import { STORY_T, PublicPart } from "~/app/test/stories-public";
import AuthCta from "~/resources/components/marketing/auth-cta";

const LABELS = {
	startLabel: STORY_T("landing.hero.cta.out"),
	dashboardLabel: STORY_T("landing.hero.cta.in"),
};

export default {
	visitor: () => (
		<PublicPart>
			<AuthCta isSignedIn={false} {...LABELS} />
		</PublicPart>
	),
	signedIn: () => (
		<PublicPart>
			<AuthCta isSignedIn {...LABELS} />
		</PublicPart>
	),
	small: () => (
		<PublicPart>
			<AuthCta isSignedIn={false} {...LABELS} size="sm" />
		</PublicPart>
	),
	inTheDocumentation: () => (
		<PublicPart>
			<AuthCta isSignedIn={false} {...LABELS} size="docs" />
		</PublicPart>
	),
	withAnIcon: () => (
		<PublicPart>
			{" "}
			<AuthCta
				isSignedIn={false}
				{...LABELS}
				icon={<ArrowRightIcon size={20} aria-hidden="true" />}
			/>
		</PublicPart>
	),
} satisfies Stories;
