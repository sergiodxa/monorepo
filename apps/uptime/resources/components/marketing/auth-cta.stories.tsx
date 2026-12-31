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
	Visitor: () => (
		<PublicPart>
			<AuthCta isSignedIn={false} {...LABELS} />
		</PublicPart>
	),
	"Signed in": () => (
		<PublicPart>
			<AuthCta isSignedIn {...LABELS} />
		</PublicPart>
	),
	Small: () => (
		<PublicPart>
			<AuthCta isSignedIn={false} {...LABELS} size="sm" />
		</PublicPart>
	),
	"In the documentation": () => (
		<PublicPart>
			<AuthCta isSignedIn={false} {...LABELS} size="docs" />
		</PublicPart>
	),
	"With an icon": () => (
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
