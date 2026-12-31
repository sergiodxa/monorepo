/**
 * The people sponsoring now, large and named, with the ways to join when no list follows them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { gap, grid } from "@sdxc/u/layout";
import { text } from "@sdxc/u/typography";
import { Heading } from "@sdxc/ui";

import type { Sponsor } from "~/app/services/sponsors";

import { Roster, JoinActions } from "~/resources/views/sponsors/roster";

/** The people sponsoring now, large and named; nothing while there are none. */
export function CurrentSponsors(handle: Handle<{ sponsors: Sponsor[]; closing: boolean }>) {
	return () => {
		let { closing, sponsors } = handle.props;
		if (sponsors.length === 0) return null;

		return (
			<section id="current" mix={[grid(), gap(4)]}>
				<Heading level={2} mix={[text("2xl")]}>
					Current sponsors
				</Heading>
				<Roster sponsors={sponsors} named actions={closing ? <JoinActions /> : null} />
			</section>
		);
	};
}
