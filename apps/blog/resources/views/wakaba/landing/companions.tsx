/**
 * The band of Wakaba's landing that introduces the companions a learner studies with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { block, gap, grid, gridTemplate, hstack, repeat, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, mi, p, pbs } from "@sdxc/u/size";
import { font, leading, text, weight } from "@sdxc/u/typography";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { nearView } from "~/resources/views/app-pages/near-view";
import { copyOf, WAKABA_ASSETS } from "~/resources/views/wakaba/parts";

/** The four companions in the order the path introduces them, each with the role it plays. */
const COMPANIONS = [
	{
		id: "kitsune",
		pose: "kitsune-pointing",
		name: "Kitsune",
		kanji: "狐",
	},
	{
		id: "oni",
		pose: "oni-correction",
		name: "Aka Oni",
		kanji: "赤鬼",
	},
	{
		id: "tanuki",
		pose: "tanuki-applause",
		name: "Tanuki",
		kanji: "狸",
	},
	{
		id: "tengu",
		pose: "tengu-teaching",
		name: "Tengu",
		kanji: "天狗",
	},
] as const;

/**
 * The companions: four characters from Japanese folklore on cards tinted after each one,
 * every card naming the moment the character appears, shown at every width so a phone
 * reader meets them too.
 *
 * @returns The render function producing the band.
 */
export function Companions(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<LandingSection id="companions" tone="tinted" inset mix={[nearView(760)]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t.companions.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.companions.title}</LandingHeader.Title>
					{t.companions.description ? (
						<LandingHeader.Description>{t.companions.description}</LandingHeader.Description>
					) : null}
				</LandingHeader>
				<ul
					mix={[
						grid(),
						gap(4),
						m(0),
						p(0),
						raw({ listStyle: "none" }),
						at("md", gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") })),
						at("xl", gridTemplate({ columns: repeat(4, "minmax(0, 1fr)") })),
					]}
				>
					{COMPANIONS.map((companion) => (
						<li
							key={companion.id}
							mix={[
								vstack({ gap: 2, align: "start" }),
								p(5),
								rounded("xl"),
								raw({ backgroundColor: `var(--wakaba-${companion.id})` }),
							]}
						>
							<img
								src={`${WAKABA_ASSETS}/characters/${companion.pose}.webp`}
								alt={t.companions.roles[companion.id].alt}
								width={360}
								height={360}
								loading="lazy"
								decoding="async"
								mix={[block(), raw({ inlineSize: "9rem", blockSize: "9rem" }), mi("auto")]}
							/>
							<p mix={[m(0), hstack({ gap: 2, align: "baseline" }), pbs(2)]}>
								<span mix={[font("display"), text("xl"), weight("bold")]}>{companion.name}</span>
								<span lang="ja" mix={[font("serif"), text("lg"), fg("brand")]}>
									{companion.kanji}
								</span>
							</p>
							<p mix={[m(0), text("sm"), weight("semibold"), fg("neutral")]}>
								{t.companions.roles[companion.id].title}
							</p>
							<p mix={[m(0), text("sm"), leading("relaxed")]}>
								{t.companions.roles[companion.id].body}
							</p>
						</li>
					))}
				</ul>
			</LandingSection>
		);
	};
}
