/**
 * The band of Wakaba's landing about its widgets, on the home screen and on the lock screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { is, m, mi } from "@sdxc/u/size";
import { font, text, weight } from "@sdxc/u/typography";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { MascotPose } from "~/resources/views/wakaba/parts";

import { nearView } from "~/resources/views/app-pages/near-view";
import { Swipeable } from "~/resources/views/app-pages/swipeable";
import { copyOf, Mascot, Phone } from "~/resources/views/wakaba/parts";

/**
 * The widgets, as captured in the iOS widget gallery with sample progress: the bonsai with a
 * 23-day streak, and the word of the day. On a wide band each caption stands on its outer
 * side with a companion, so the two phones sit together in the middle.
 *
 * @returns The render function producing the band.
 */
export function Widgets(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<LandingSection id="widgets" tone="tinted" inset mix={[nearView(900)]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t.widgets.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.widgets.title}</LandingHeader.Title>
					{t.widgets.description ? (
						<LandingHeader.Description>{t.widgets.description}</LandingHeader.Description>
					) : null}
				</LandingHeader>
				<div
					mix={[
						mi("auto"),
						is("full"),
						raw({
							maxInlineSize: "36rem",
							"@container (min-width: 60rem)": { maxInlineSize: "64rem" },
						}),
					]}
				>
					<Swipeable
						label={t.widgets.title}
						column="min(82cqi, 16rem)"
						fitsFrom="35rem"
						fitColumn="minmax(0, 1fr)"
					>
						<li mix={[raw({ minInlineSize: "0" })]}>
							<WidgetShot
								side="start"
								mascot="tanuki-celebrate"
								screen="widget-progress"
								title={t.widgets.progress.title}
								sizes={t.widgets.progress.sizes}
								body={t.widgets.progress.body}
							/>
						</li>
						<li mix={[raw({ minInlineSize: "0" })]}>
							<WidgetShot
								side="end"
								mascot="tengu-teaching"
								screen="widget-word"
								title={t.widgets.word.title}
								sizes={t.widgets.word.sizes}
								body={t.widgets.word.body}
							/>
						</li>
					</Swipeable>
				</div>
			</LandingSection>
		);
	};
}

namespace WidgetShot {
	/** Props of one widget capture and its caption. */
	export interface Props {
		/** Which side of the pair the capture stands on; its caption faces outward from it. */
		side: "start" | "end";
		mascot: MascotPose;
		screen: "widget-progress" | "widget-word";
		title: string;
		/** The widget sizes iOS offers for it. */
		sizes: string;
		body: string;
	}
}

/**
 * One widget gallery capture in a phone with its caption: under the phone on a narrow band,
 * and beside it on the outer side once the band is wide, led by the companion that fits it.
 *
 * @param handle Runtime handle carrying the capture, its side, companion and caption.
 * @returns The render function producing the captioned capture.
 */
function WidgetShot(handle: Handle<WidgetShot.Props>) {
	return () => {
		let { body, mascot, screen, side, sizes, title } = handle.props;
		let start = side === "start";
		return (
			<figure
				mix={[
					m(0),
					raw({
						minInlineSize: "0",
						display: "flex",
						flexDirection: "column",
						gap: "0.75rem",
						"@container (min-width: 60rem)": {
							display: "grid",
							alignItems: "center",
							gap: "1.5rem",
							gridTemplateColumns: start ? "minmax(0, 1fr) 15rem" : "15rem minmax(0, 1fr)",
						},
					}),
				]}
			>
				<div
					mix={[
						raw({
							inlineSize: "100%",
							maxInlineSize: "16rem",
							marginInline: "auto",
							"@container (min-width: 60rem)": { order: start ? "2" : "1", maxInlineSize: "none" },
						}),
					]}
				>
					<Phone screen={screen} />
				</div>
				<figcaption
					mix={[
						text("sm"),
						raw({
							display: "flex",
							flexDirection: "column",
							alignItems: "start",
							gap: "0.25rem",
							"@container (min-width: 60rem)": {
								order: start ? "1" : "2",
								alignItems: start ? "end" : "start",
								textAlign: start ? "end" : "start",
							},
						}),
					]}
				>
					<span
						mix={[
							raw({
								display: "none",
								"@container (min-width: 60rem)": { display: "block", paddingBlockEnd: "0.5rem" },
							}),
						]}
					>
						<Mascot pose={mascot} size="md" tilt={start ? -6 : 6} />
					</span>
					<span mix={[weight("semibold"), text("lg"), font("display")]}>{title}</span>
					<span mix={[text("xs"), weight("semibold"), fg("brand")]}>{sizes}</span>
					<span mix={[fg("neutral"), raw({ maxInlineSize: "20rem" })]}>{body}</span>
				</figcaption>
			</figure>
		);
	};
}
