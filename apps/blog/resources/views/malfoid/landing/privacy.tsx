/**
 * The band of Malfoid's landing that says what the pack keeps, which is nothing, and links the
 * policy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { p, pbs } from "@sdxc/u/size";
import { Link } from "@sdxc/ui";
import { CheckList, CheckRow, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { BandProps } from "~/resources/views/malfoid/landing/band";

import { nearView } from "~/resources/views/app-pages/near-view";
import { inLocale, StickerImage } from "~/resources/views/malfoid/parts";
import routes from "~/routes/web";

/**
 * Privacy as plain facts on an ivory card, with Malfoid's arms crossed on its corner: she
 * isn't interested in your data.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Privacy(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="privacy" mix={[nearView(520)]}>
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
							{t.privacyLine} {t.privacy.extra}{" "}
							<Link href={inLocale(routes.malfoid.privacy.href(), t.locale)}>{t.privacy.link}</Link>
						</LandingHeader.Description>
					</LandingHeader>
					<div
						mix={[
							p(6),
							pbs(12),
							rounded("xl"),
							raw({ backgroundColor: "var(--app-card)", position: "relative" }),
							at("md", [p(8), pbs(12)]),
						]}
					>
						<div
							mix={[
								raw({
									position: "absolute",
									insetBlockStart: "-3.25rem",
									insetInlineEnd: "1rem",
									inlineSize: "6.5rem",
									rotate: "6deg",
								}),
							]}
						>
							<StickerImage id="arms-crossed" sizes="104px" decorative />
						</div>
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
