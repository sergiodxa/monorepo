/**
 * One wall of sponsors, which the current and the past ones are both drawn with, and the ways to
 * join that close the page's last wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { items } from "@sdxc/u/layout";
import { LinkButton } from "@sdxc/ui";
import { SponsorWall } from "@sdxc/ui/landing";

import type { Sponsor } from "~/app/services/sponsors";

import { PROFILE } from "~/config/profile";

export namespace Roster {
	export interface Props {
		sponsors: Sponsor[];
		/** Draws each sponsor large with their name under the picture, for the people sponsoring now. */
		named?: boolean;
		/** The ways to join, closing the wall; the page passes them to its last list only. */
		actions?: RemixNode;
	}
}

/**
 * Renders one list as a sponsor wall set on the column's start edge, the way the rest of
 * the page reads. Every circle links the sponsor's GitHub profile and is named for
 * assistive technology; a picture that fails shows the sponsor's initials.
 */
export function Roster(handle: Handle<Roster.Props>) {
	return () => {
		let { actions, named, sponsors } = handle.props;

		return (
			<SponsorWall align="start">
				<SponsorWall.Individuals>
					<SponsorWall.People mix={[items("start")]}>
						{sponsors.map((sponsor) => (
							<SponsorWall.Person
								key={sponsor.login}
								href={sponsor.url}
								name={sponsor.name}
								src={sponsor.avatarUrl}
								size={named ? "lg" : undefined}
								showName={named}
								rel="noreferrer"
							/>
						))}
					</SponsorWall.People>
				</SponsorWall.Individuals>
				{actions ? <SponsorWall.Actions>{actions}</SponsorWall.Actions> : null}
			</SponsorWall>
		);
	};
}

/** The two ongoing and one-off ways to join the list, closing the page's last wall. */
export function JoinActions() {
	return () => (
		<>
			<LinkButton href={PROFILE.github.sponsor} color="brand">
				Sponsor me on GitHub
			</LinkButton>
			<LinkButton href={PROFILE.kofi.profile} variant="outline" color="neutral">
				Give once on Ko-fi
			</LinkButton>
		</>
	);
}
