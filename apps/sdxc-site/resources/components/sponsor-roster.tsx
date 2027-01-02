/**
 * The sponsors page's two lists: who funds the work now, named in a window beside the
 * pitch, and who funded it before, as a wall of avatars that closes the page with the
 * ways to join them. Both read the stored roster, so every name is a real sponsorship.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixOptions } from "@sdxc/markdown/remix";
import type { Handle } from "remix/component";

import { HeartIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is, m, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { leading, text, weight } from "@sdxc/u/typography";
import { Avatar, LinkButton } from "@sdxc/ui";
import { Skeleton } from "@sdxc/ui/app/skeleton";
import { SponsorWall } from "@sdxc/ui/landing";
import { Frame } from "remix/component";

import type { Sponsor, SponsorRoster } from "~/app/services/sponsors";
import type { MarkdownProps } from "~/resources/components/markdown-props";

import { SPONSORED_LOGIN } from "~/app/services/sponsors";
import FramedPanel, { FRAMED_PANEL_CONTAINER } from "~/resources/components/framed-panel";
import SectionBlock from "~/resources/components/section-block";
import { SponsorSeat } from "~/resources/components/sponsors";

/** The GitHub Sponsors profile the sponsorships are taken through. */
const SPONSOR_PROFILE_HREF = `https://github.com/sponsors/${SPONSORED_LOGIN}`;

/** The ruling between roster rows, the hairline every landing surface uses. */
const HAIRLINE = "var(--ui-landing-hairline, color-mix(in oklch, CanvasText 8%, transparent))";

/** How many empty seats the window draws while nobody sponsors the work publicly. */
const EMPTY_SEATS = 5;

/** Rows the current-sponsors window reserves, matching the public roster the frame fills in. */
const CURRENT_SEATS = 6;

/** Circles the past wall reserves, matching the public roster the frame fills in. */
const PAST_SEATS = 77;

/** Name-bar widths the fallback cycles, so the reserved rows read as names of different lengths. */
const NAME_WIDTHS = ["7.5rem", "9rem", "6.5rem", "8.5rem", "10rem", "7rem"];

/**
 * The ruled grid both the loaded roster and its fallback draw, two names to a row once the
 * window is wide enough.
 */
const ROSTER = [
	m(0),
	p(0),
	raw({
		listStyle: "none",
		display: "grid",
		gridTemplateColumns: "minmax(0, 1fr)",
		marginBlockEnd: "-1px",
	}),
	when("& > li", raw({ boxShadow: `0 1px 0 ${HAIRLINE}`, minInlineSize: 0 })),
	at("md", FRAMED_PANEL_CONTAINER, [
		raw({ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }),
		when(
			"& > li:nth-child(odd):not(:last-child)",
			raw({ boxShadow: `1px 0 0 ${HAIRLINE}, 0 1px 0 ${HAIRLINE}` }),
		),
		when("& > li:nth-child(odd):last-child", raw({ gridColumn: "1 / -1" })),
	]),
];

/** The box of one roster row, shared by a named sponsor and a reserved seat. */
const ROSTER_ROW = [
	hstack({ gap: 3, align: "center" }),
	raw({
		boxSizing: "border-box",
		minBlockSize: "3.5rem",
		paddingInline: "1rem",
		paddingBlock: "0.75rem",
	}),
];

namespace CurrentSponsors {
	export interface Props {
		roster: SponsorRoster;
	}
}

/**
 * Renders the window of current sponsors: one ruled row per sponsor with their picture
 * and name, two to a row once the window is wide enough. An odd last row spans both
 * columns, so the ruling never leaves an empty cell. With nobody listed, the window
 * says where a first sponsor will appear instead.
 */
export function CurrentSponsors(handle: Handle<CurrentSponsors.Props>) {
	return () => {
		let { current, past } = handle.props.roster;

		if (current.length === 0) {
			return (
				<FramedPanel title="github.com/sponsors/sergiodxa" label="GitHub Sponsors">
					<div mix={[vstack({ gap: 4, align: "start" }), p(6, 4)]}>
						<ul
							aria-hidden="true"
							mix={[hstack({ gap: 2, align: "center" }), m(0), p(0), raw({ listStyle: "none" })]}
						>
							{Array.from({ length: EMPTY_SEATS }, (_, index) => (
								<li
									key={index}
									mix={[
										raw({
											inlineSize: "2.5rem",
											blockSize: "2.5rem",
											borderRadius: "9999px",
											border: "1px dashed color-mix(in oklch, CanvasText 24%, transparent)",
										}),
									]}
								/>
							))}
						</ul>
						<p mix={[m(0), text("sm"), leading("relaxed"), fg("neutral")]}>
							Public sponsorships are listed here as soon as someone makes one.
						</p>
					</div>
				</FramedPanel>
			);
		}

		return (
			<FramedPanel
				title="Current sponsors"
				meta={String(current.length)}
				footer={
					past.length > 0 ? (
						<a href="#past" mix={[fg("neutral"), raw({ textUnderlineOffset: "0.2em" })]}>
							And {past.length} past {past.length === 1 ? "sponsor" : "sponsors"}, below
						</a>
					) : (
						"Listed from GitHub Sponsors"
					)
				}
			>
				<ul mix={ROSTER}>
					{current.map((sponsor) => (
						<li key={sponsor.login}>
							<a
								href={sponsor.url}
								rel="noreferrer"
								mix={[
									...ROSTER_ROW,
									raw({ textDecoration: "none", outlineOffset: "-2px" }),
									text("sm"),
									weight("medium"),
									fg("neutral.emphasis"),
									when(
										"&:hover",
										raw({ backgroundColor: "color-mix(in oklch, CanvasText 3%, transparent)" }),
									),
								]}
							>
								<SponsorAvatar sponsor={sponsor} />
								<span
									mix={[
										raw({
											minInlineSize: 0,
											overflow: "hidden",
											textOverflow: "ellipsis",
											whiteSpace: "nowrap",
										}),
									]}
								>
									{sponsor.name}
								</span>
							</a>
						</li>
					))}
				</ul>
			</FramedPanel>
		);
	};
}

namespace SponsorAvatar {
	export interface Props {
		sponsor: Sponsor;
	}
}

/**
 * Renders one sponsor's picture, falling back to their initials while it loads or when it
 * fails. The picture is decorative beside the name, so its text alternative is empty.
 */
function SponsorAvatar(handle: Handle<SponsorAvatar.Props>) {
	return () => {
		let { sponsor } = handle.props;

		return (
			<Avatar size="sm" mix={[raw({ flexShrink: 0 })]}>
				<Avatar.Image src={sponsor.avatarUrl} alt="" loading="lazy" />
				<Avatar.Fallback>{sponsor.name.trim().slice(0, 2).toUpperCase()}</Avatar.Fallback>
			</Avatar>
		);
	};
}

namespace PastSponsors {
	export interface Props {
		sponsors: Sponsor[];
	}
}

/**
 * Renders everyone who funded the work before as a centred wall of avatars, each named
 * for assistive technology and as a tooltip, then the ways to join the current list.
 * Draws nothing while the list is empty, so the page closes on the band above it.
 */
export function PastSponsors(handle: Handle<PastSponsors.Props>) {
	return () => {
		let { sponsors } = handle.props;
		if (sponsors.length === 0) return null;

		return (
			<SectionBlock id="past" eyebrow="Thank you too" title="Past sponsors" align="center">
				<p>
					{sponsors.length === 1
						? "One sponsor has funded this work before. It would not be here without them."
						: `${sponsors.length} people and teams have funded this work before. It would not be here without them.`}
				</p>

				<SponsorWall mix={[is("100%"), raw({ marginBlockStart: "1rem" })]}>
					<SponsorWall.Individuals>
						<SponsorWall.People>
							{sponsors.map((sponsor) => (
								<SponsorWall.Person
									key={sponsor.login}
									href={sponsor.url}
									name={sponsor.name}
									src={sponsor.avatarUrl}
									size="sm"
									rel="noreferrer"
								/>
							))}
						</SponsorWall.People>
					</SponsorWall.Individuals>
					<SponsorWall.Actions>
						<LinkButton href={SPONSOR_PROFILE_HREF} color="brand" rel="noreferrer">
							<HeartIcon size={16} aria-hidden="true" />
							Sponsor on GitHub
						</LinkButton>
						<LinkButton
							href="https://ko-fi.com/sergiodxa"
							variant="outline"
							color="neutral"
							rel="noreferrer"
						>
							Give once on Ko-fi
						</LinkButton>
					</SponsorWall.Actions>
				</SponsorWall>
			</SectionBlock>
		);
	};
}

/**
 * The window a stored sponsors page shows before the frame names anyone. It keeps the
 * framed list and leaves the pictures, the names and the count out.
 */
export function CurrentSponsorsFallback(_handle: Handle) {
	return () => (
		<FramedPanel title="Current sponsors" footer="Listed from GitHub Sponsors">
			<ul aria-hidden="true" mix={ROSTER}>
				{Array.from({ length: CURRENT_SEATS }, (_, index) => (
					<li key={index}>
						<div mix={ROSTER_ROW}>
							<span
								mix={[
									raw({
										inlineSize: "2rem",
										blockSize: "2rem",
										borderRadius: "9999px",
										flexShrink: 0,
										backgroundColor: "color-mix(in oklch, CanvasText 10%, transparent)",
									}),
								]}
							/>
							<Skeleton
								mix={[
									is(NAME_WIDTHS[index % NAME_WIDTHS.length] ?? "8rem"),
									raw({ blockSize: "0.75rem" }),
								]}
							/>
						</div>
					</li>
				))}
			</ul>
		</FramedPanel>
	);
}

/**
 * The past-sponsors band a stored page shows before the frame names anyone. It keeps the
 * heading, the wall and the actions, and leaves the pictures and the count out.
 */
export function PastSponsorsFallback(_handle: Handle) {
	return () => (
		<SectionBlock id="past" eyebrow="Thank you too" title="Past sponsors" align="center">
			<p>People and teams have funded this work before. It would not be here without them.</p>

			<SponsorWall mix={[is("100%"), raw({ marginBlockStart: "1rem" })]}>
				<SponsorWall.Individuals>
					<SponsorWall.People>
						{Array.from({ length: PAST_SEATS }, (_, index) => (
							<SponsorSeat key={index} size="sm" />
						))}
					</SponsorWall.People>
				</SponsorWall.Individuals>
				<SponsorWall.Actions>
					<LinkButton href={SPONSOR_PROFILE_HREF} color="brand" rel="noreferrer">
						<HeartIcon size={16} aria-hidden="true" />
						Sponsor on GitHub
					</LinkButton>
					<LinkButton
						href="https://ko-fi.com/sergiodxa"
						variant="outline"
						color="neutral"
						rel="noreferrer"
					>
						Give once on Ko-fi
					</LinkButton>
				</SponsorWall.Actions>
			</SponsorWall>
		</SectionBlock>
	);
}

/**
 * The `current-sponsors` tag as the sponsors page draws it: a lazy frame whose window
 * stays in the stored HTML, and whose names the browser loads from the roster route.
 *
 * @returns The tag's component, to spread over the page's component map.
 */
export function sponsorRosterTags(): NonNullable<RemixOptions["components"]> {
	return {
		"current-sponsors": function CurrentSponsorsTag(_handle: Handle<MarkdownProps>) {
			return () => (
				<Frame src="/frames/sponsor-roster" loading="lazy" fallback={<CurrentSponsorsFallback />} />
			);
		},
	};
}
