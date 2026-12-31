/**
 * A story for the line naming who runs the site.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { PublicPart } from "~/app/test/stories-public";
import SiteOwnerCard from "~/resources/components/site-owner-card";

export default {
	Owner: () => (
		<PublicPart>
			<SiteOwnerCard />
		</PublicPart>
	),
} satisfies Stories;
