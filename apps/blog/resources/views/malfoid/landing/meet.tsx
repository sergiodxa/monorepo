/**
 * The band of Malfoid's landing that introduces her by letting her answer a conversation with two
 * stickers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, p, pbs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { BandProps } from "~/resources/views/malfoid/landing/band";

import { Bubble, Reply } from "~/resources/views/malfoid/landing/conversation";

/**
 * Who Malfoid is, beside a conversation she answers without a word, so the pack is seen
 * doing its job: the stickers are the replies.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function MeetMalfoid(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="meet">
				<div
					mix={[
						grid(),
						gap(10),
						raw({ alignItems: "center" }),
						at("lg", gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") })),
					]}
				>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t.meet.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t.meet.title}</LandingHeader.Title>
						<LandingHeader.Description>
							{t.meet.body[0]}
							<span mix={[raw({ display: "block" }), pbs(3)]}>{t.meet.body[1]}</span>
						</LandingHeader.Description>
					</LandingHeader>
					<figure
						mix={[
							m(0),
							p(6),
							rounded("xl"),
							vstack({ gap: 3, align: "stretch" }),
							shadow("lg"),
							raw({ backgroundColor: "var(--app-card)" }),
							at("md", p(8)),
						]}
					>
						<Bubble>{t.meet.conversation[0]}</Bubble>
						<Reply id="death-stare" locale={t.locale} tilt={3} />
						<Bubble>{t.meet.conversation[1]}</Bubble>
						<Reply id="hiding-smile" locale={t.locale} tilt={-3} />
						<figcaption mix={[text("xs"), fg("neutral"), pbs(2)]}>{t.meet.caption}</figcaption>
					</figure>
				</div>
			</LandingSection>
		);
	};
}
