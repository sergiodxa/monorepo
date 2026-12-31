/**
 * The opening of the apps showcase: what these apps are, in words, so the first app's band brings
 * the first picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { AccentText, LandingHeader, LandingHero } from "@sdxc/ui/landing";

import type { AppsPage } from "~/app/services/apps-page";

/**
 * Draws `heading` with `accent` wrapped in AccentText when that word appears in it.
 */
function accentTitle(heading: string, accent: string): RemixNode {
	let index = heading.indexOf(accent);
	if (index < 0) return heading;
	return (
		<>
			{heading.slice(0, index)}
			<AccentText>{accent}</AccentText>
			{heading.slice(index + accent.length)}
		</>
	);
}

/**
 * The page opener: eyebrow, title and pitch only, so the first product band carries the
 * visual rather than a second staged collage above it.
 */
export function Hero(handle: Handle<{ page: AppsPage }>) {
	return () => {
		let { page } = handle.props;

		return (
			<LandingHero id="top" tone="plain" spacing="compact">
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="quiet">{page.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{accentTitle(page.heading, page.accent)}</LandingHeader.Title>
					<LandingHeader.Description>{page.intro}</LandingHeader.Description>
				</LandingHero.Header>
			</LandingHero>
		);
	};
}
