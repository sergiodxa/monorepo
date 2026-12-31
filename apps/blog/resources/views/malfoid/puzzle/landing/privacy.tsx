/**
 * The band of Malfoid Puzzle's landing that says what the game keeps, and links the policy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { rounded, shadow } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { p } from "@sdxc/u/size";
import { Link } from "@sdxc/ui";
import { CheckList, CheckRow, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { BandProps } from "~/resources/views/malfoid/puzzle/landing/band";

import { nearView } from "~/resources/views/app-pages/near-view";
import { inLocale } from "~/resources/views/malfoid/parts";
import routes from "~/routes/web";

/**
 * Privacy as plain facts on a card, with the full policy one link away.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Privacy(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="privacy" mix={[nearView(480)]}>
				<div
					mix={[
						grid(),
						gap(8),
						raw({ alignItems: "center" }),
						at("lg", gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") })),
					]}
				>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t.privacy.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t.privacy.title}</LandingHeader.Title>
						<LandingHeader.Description>
							<Link href={inLocale(routes.malfoidPuzzle.privacy.href(), t.locale)}>
								{t.privacy.link}
							</Link>
						</LandingHeader.Description>
					</LandingHeader>
					<div
						mix={[
							p(6),
							rounded("xl"),
							shadow("surface"),
							raw({ backgroundColor: "var(--app-card)" }),
							at("md", p(8)),
						]}
					>
						<CheckList>
							{t.privacy.facts.map((fact) => (
								<CheckRow key={fact}>{fact}</CheckRow>
							))}
						</CheckList>
					</div>
				</div>
			</LandingSection>
		);
	};
}
