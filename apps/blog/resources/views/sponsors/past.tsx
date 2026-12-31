/**
 * The people who sponsored before, as a wall of small pictures that closes the page with the ways
 * to join.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { gap, grid } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Heading } from "@sdxc/ui";

import type { Sponsor } from "~/app/services/sponsors";

import { Roster, JoinActions } from "~/resources/views/sponsors/roster";

/** The people who sponsored before, as a wall of small pictures; nothing while there are none. */
export function PastSponsors(handle: Handle<{ sponsors: Sponsor[] }>) {
	return () => {
		let { sponsors } = handle.props;
		if (sponsors.length === 0) return null;

		return (
			<section id="past" mix={[grid(), gap(4)]}>
				<Heading level={2} mix={[text("2xl")]}>
					Past sponsors
				</Heading>
				<p mix={[m(0), fg("neutral")]}>Thank you to everyone who sponsored before.</p>
				<Roster sponsors={sponsors} actions={<JoinActions />} />
			</section>
		);
	};
}
