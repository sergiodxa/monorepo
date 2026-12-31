/**
 * The band of Malfoid's landing with the three facts a buyer checks before installing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, p, pbs } from "@sdxc/u/size";
import { font, leading, text, weight } from "@sdxc/u/typography";
import { Heading } from "@sdxc/ui";
import { LandingSection } from "@sdxc/ui/landing";

import type { BandProps } from "~/resources/views/malfoid/landing/band";

/**
 * The practical facts in a quiet row of three, each under a short blush rule.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Details(handle: Handle<BandProps>) {
	return () => (
		<LandingSection id="details" spacing="compact">
			<ul
				mix={[
					grid(),
					gap(8),
					m(0),
					p(0),
					raw({ listStyle: "none" }),
					at("md", gridTemplate({ columns: repeat(3, "minmax(0, 1fr)") })),
				]}
			>
				{handle.props.t.details.map((detail) => (
					<li key={detail.title} mix={[vstack({ gap: 2, align: "start" })]}>
						<span
							aria-hidden="true"
							mix={[
								rounded("full"),
								raw({
									inlineSize: "2.5rem",
									blockSize: "0.25rem",
									backgroundColor: "var(--malfoid-blush)",
								}),
							]}
						/>
						<Heading mix={[m(0), font("display"), text("xl"), weight("semibold"), pbs(2)]}>
							{detail.title}
						</Heading>
						<p mix={[m(0), leading("relaxed"), fg("neutral")]}>{detail.body}</p>
					</li>
				))}
			</ul>
		</LandingSection>
	);
}
