/**
 * The band of Wakaba's landing with a screen of each kind of exercise.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { is, maxIs, mi } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { nearView } from "~/resources/views/app-pages/near-view";
import { Swipeable } from "~/resources/views/app-pages/swipeable";
import { copyOf, Phone } from "~/resources/views/wakaba/parts";

/** The real screen of each kind of question, in the order the copy lists them. */
const EXERCISE_SCREENS = [
	"listening",
	"speaking",
	"build-sentence",
	"conjugation",
	"oni-correction",
] as const;

/**
 * The exercises side by side: five real screens in a row that scrolls sideways on narrow
 * screens with each phone snapping into place, and sits whole on a wide one.
 *
 * @returns The render function producing the band.
 */
export function Exercises(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<LandingSection id="exercises" mix={[nearView(820)]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t.exercises.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.exercises.title}</LandingHeader.Title>
					{t.exercises.description ? (
						<LandingHeader.Description>{t.exercises.description}</LandingHeader.Description>
					) : null}
				</LandingHeader>
				<Swipeable
					label={t.exercises.listLabel}
					column="min(78cqi, 16rem)"
					fitsFrom="60rem"
					fitColumn="minmax(0, 1fr)"
				>
					{EXERCISE_SCREENS.map((screen, index) => (
						<li
							key={screen}
							mix={[
								vstack({ gap: 3, align: "stretch" }),
								maxIs("16rem"),
								mi("auto"),
								is("full"),
								raw({ minInlineSize: "0" }),
							]}
						>
							<Phone screen={screen} />
							<span mix={[vstack({ gap: 1, align: "start" }), text("sm")]}>
								<span mix={[weight("semibold"), text("base")]}>
									{t.exercises.items[index]?.title}
								</span>
								<span mix={[fg("neutral")]}>{t.exercises.items[index]?.body}</span>
							</span>
						</li>
					))}
				</Swipeable>
			</LandingSection>
		);
	};
}
