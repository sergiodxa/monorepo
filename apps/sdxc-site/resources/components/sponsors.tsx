/**
 * The people funding this work, as a wall of their GitHub avatars, and the links to join
 * them: the page that makes the case for it and the sponsorship profile itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixOptions } from "@sdxc/markdown/remix";
import type { Handle } from "remix/component";

import { HeartIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { is } from "@sdxc/u/size";
import { LinkButton } from "@sdxc/ui";
import { SponsorWall } from "@sdxc/ui/landing";
import { Frame } from "remix/component";

import type { Sponsor } from "~/app/services/sponsors";
import type { MarkdownProps } from "~/resources/components/markdown-props";

import { SPONSORED_LOGIN } from "~/app/services/sponsors";
import SectionBlock from "~/resources/components/section-block";
import routes from "~/routes/web";

/** The GitHub Sponsors profile the sponsorships are taken through. */
const SPONSOR_PROFILE_HREF = `https://github.com/sponsors/${SPONSORED_LOGIN}`;

/** What the block is titled, everywhere it appears. */
const HEADING = "People who fund this work";

/** Circles the landing wall reserves, matching the public roster the frame fills in. */
const WALL_SEATS = 6;

/** The sentence under the heading, shared by the loaded wall and its fallback. */
const LEAD =
	"The collection is written and maintained in the open, funded through GitHub Sponsors by the people and teams below.";

namespace Sponsors {
	export interface Props {
		sponsors: Sponsor[];
	}
}

/**
 * Renders the current sponsors as a wall of their GitHub avatars, then the ways to join
 * them. Every circle is a real sponsor's profile, so the wall claims no tier nobody has
 * taken, and it renders nothing while nobody funds the work.
 */
export default function Sponsors(handle: Handle<Sponsors.Props>) {
	return () => {
		let { sponsors } = handle.props;
		if (sponsors.length === 0) return null;

		return (
			<SectionBlock id="sponsors" eyebrow="Sponsors" title={HEADING} align="center">
				<p>{LEAD}</p>

				<SponsorWall mix={[is("100%"), raw({ marginBlockStart: "1rem" })]}>
					<SponsorWall.Individuals>
						<SponsorWall.People>
							{sponsors.map((sponsor) => (
								<SponsorWall.Person
									key={sponsor.login}
									href={sponsor.url}
									name={sponsor.name}
									src={sponsor.avatarUrl}
									size="lg"
									rel="noreferrer"
								/>
							))}
						</SponsorWall.People>
					</SponsorWall.Individuals>
					<SponsorActions />
				</SponsorWall>
			</SectionBlock>
		);
	};
}

/**
 * The two ways to join the wall, kept on the fallback so the band's actions are already
 * there when the pictures arrive.
 */
function SponsorActions(_handle: Handle) {
	return () => (
		<SponsorWall.Actions>
			<LinkButton href={routes.sponsors.href()} color="brand">
				<HeartIcon size={16} aria-hidden="true" />
				Sponsor this work
			</LinkButton>
			<LinkButton href={SPONSOR_PROFILE_HREF} variant="outline" color="neutral">
				GitHub Sponsors
			</LinkButton>
		</SponsorWall.Actions>
	);
}

namespace SponsorSeat {
	export interface Props {
		/** Circle diameter, matching {@link SponsorWall.Person}: `lg` on the landing, `sm` on the past wall. */
		size: "lg" | "sm";
	}
}

/**
 * One unnamed circle in a sponsor wall. The fallback draws these in place of pictures, so
 * the wall keeps its row while the frame is still on its way.
 */
export function SponsorSeat(handle: Handle<SponsorSeat.Props>) {
	return () => {
		let diameter = handle.props.size === "lg" ? "3.5rem" : "2rem";

		return (
			<li
				aria-hidden="true"
				mix={[
					raw({
						inlineSize: diameter,
						blockSize: diameter,
						borderRadius: "9999px",
						backgroundColor: "color-mix(in oklch, CanvasText 10%, transparent)",
					}),
				]}
			/>
		);
	};
}

/**
 * The landing band a stored page shows before the frame names anyone. It keeps the heading,
 * the sentence, the wall and the actions, and leaves the pictures out.
 */
export function SponsorsFallback(_handle: Handle) {
	return () => (
		<SectionBlock id="sponsors" eyebrow="Sponsors" title={HEADING} align="center">
			<p>{LEAD}</p>

			<SponsorWall mix={[is("100%"), raw({ marginBlockStart: "1rem" })]}>
				<SponsorWall.Individuals>
					<SponsorWall.People>
						{Array.from({ length: WALL_SEATS }, (_, index) => (
							<SponsorSeat key={index} size="lg" />
						))}
					</SponsorWall.People>
				</SponsorWall.Individuals>
				<SponsorActions />
			</SponsorWall>
		</SectionBlock>
	);
}

/**
 * The `current-sponsors` tag: a lazy frame, so a stored page holds the band and the
 * browser loads the pictures. The band the frame replaces draws nothing while the list is empty.
 *
 * @returns The tag's component, to spread over the page's component map.
 */
export function sponsorTags(): NonNullable<RemixOptions["components"]> {
	return {
		"current-sponsors": function CurrentSponsors(_handle: Handle<MarkdownProps>) {
			return () => <Frame src="/frames/sponsors" loading="lazy" fallback={<SponsorsFallback />} />;
		},
	};
}
