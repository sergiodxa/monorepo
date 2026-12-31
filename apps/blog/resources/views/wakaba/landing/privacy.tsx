/**
 * The band of Wakaba's landing that says what the app keeps, and links the policy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { p } from "@sdxc/u/size";
import { Link } from "@sdxc/ui";
import { CheckList, CheckRow, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { inLanguage } from "~/resources/content/wakaba/pages";
import { nearView } from "~/resources/views/app-pages/near-view";
import { copyOf, Mascot } from "~/resources/views/wakaba/parts";
import routes from "~/routes/web";

/**
 * The band width from which the privacy copy and its card sit side by side, wide enough that
 * the Kitsune sitting on the card's corner clears the first line of the list.
 */
const PRIVACY_SIDE_BY_SIDE = "@container (min-width: 64rem)";

/**
 * Privacy as plain facts, each one checked against the app's code: no account, practice on
 * the device, progress in the learner's own iCloud and speech recognised on the device.
 * Kitsune sits on the card's corner on a wide band and beside the title on a narrow one.
 *
 * @returns The render function producing the band.
 */
export function Privacy(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<LandingSection id="privacy" mix={[nearView(520)]}>
				<div
					mix={[
						grid(),
						gap(8),
						raw({
							alignItems: "center",
							[PRIVACY_SIDE_BY_SIDE]: { gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)" },
						}),
					]}
				>
					<div
						mix={[
							raw({
								display: "flex",
								alignItems: "start",
								gap: "1rem",
								"--ui-landing-header-end": "0",
							}),
						]}
					>
						<LandingHeader>
							<LandingHeader.Eyebrow>{t.privacy.eyebrow}</LandingHeader.Eyebrow>
							<LandingHeader.Title>{t.privacy.title}</LandingHeader.Title>
							<LandingHeader.Description>
								{t.privacy.description}{" "}
								<Link href={inLanguage(routes.wakaba.privacy.href(), t.locale)}>
									{t.header.privacy}
								</Link>
							</LandingHeader.Description>
						</LandingHeader>
						<div
							mix={[
								raw({
									flexShrink: "0",
									paddingBlockStart: "1.5rem",
									inlineSize: "clamp(4.5rem, 20cqi, 7.5rem)",
									marginInlineStart: "auto",
									[PRIVACY_SIDE_BY_SIDE]: { display: "none" },
								}),
							]}
						>
							<Mascot pose="kitsune-study" size="fill" tilt={3} />
						</div>
					</div>
					<div
						mix={[
							p(6),
							rounded("xl"),
							raw({ backgroundColor: "var(--app-card)", position: "relative" }),
							at("md", p(8)),
						]}
					>
						<div
							mix={[
								raw({
									display: "none",
									position: "absolute",
									insetBlockStart: "-3.5rem",
									insetInlineEnd: "1rem",
									[PRIVACY_SIDE_BY_SIDE]: { display: "block" },
								}),
							]}
						>
							<Mascot pose="kitsune-study" size="md" tilt={3} />
						</div>
						<CheckList>
							{t.privacy.checks.map((check) => (
								<CheckRow key={check}>{check}</CheckRow>
							))}
						</CheckList>
					</div>
				</div>
			</LandingSection>
		);
	};
}
