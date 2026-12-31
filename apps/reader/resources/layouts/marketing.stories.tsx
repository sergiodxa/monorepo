/**
 * Stories of the header and footer around every public page: signed out, signed in, on a developer's
 * machine, in Spanish, and with a menu open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import {
	STORY_LOCALE,
	STORY_LOCALE_ES,
	STORY_T,
	STORY_T_ES,
	StoryPage,
	StoryPress,
} from "~/app/test/stories";
import MarketingLayout from "~/resources/layouts/marketing";

/** One short band between the header and the footer. */
function Band(_handle: Handle) {
	return () => (
		<LandingSection>
			<LandingHeader>
				<LandingHeader.Title>{STORY_T("landing.faq.title")}</LandingHeader.Title>
			</LandingHeader>
		</LandingSection>
	);
}

export default {
	signedOut: () => (
		<StoryPage locale={STORY_LOCALE}>
			<MarketingLayout t={STORY_T} isSignedIn={false}>
				<Band />
			</MarketingLayout>
		</StoryPage>
	),
	signedIn: () => (
		<StoryPage locale={STORY_LOCALE}>
			<MarketingLayout t={STORY_T} isSignedIn>
				<Band />
			</MarketingLayout>
		</StoryPage>
	),
	onADevelopersMachine: () => (
		<StoryPage locale={STORY_LOCALE}>
			<MarketingLayout t={STORY_T} isSignedIn={false} devLogin>
				<Band />
			</MarketingLayout>
		</StoryPage>
	),
	inSpanish: () => (
		<StoryPage locale={STORY_LOCALE_ES}>
			<MarketingLayout t={STORY_T_ES} isSignedIn={false}>
				<Band />
			</MarketingLayout>
		</StoryPage>
	),
	menuOpen: () => (
		<StoryPage locale={STORY_LOCALE}>
			<StoryPress selector='[data-slot="site-header-group-trigger"]'>
				<MarketingLayout t={STORY_T} isSignedIn={false}>
					<Band />
				</MarketingLayout>
			</StoryPress>
		</StoryPage>
	),
	sheetOnAPhone: () => (
		<StoryPage locale={STORY_LOCALE}>
			<StoryPress selector='[data-slot="site-header-menu-button"]'>
				<MarketingLayout t={STORY_T} isSignedIn={false}>
					<Band />
				</MarketingLayout>
			</StoryPress>
		</StoryPage>
	),
} satisfies Stories;
