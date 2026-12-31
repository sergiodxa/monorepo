/**
 * A story for the team a comparison is decided for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage } from "~/app/test/stories-public";
import { comparisons } from "~/resources/content/marketing";
import ComparisonPerfectFor from "~/resources/views/marketing/comparison/perfect-for";

export default {
	Team: () => (
		<BandPage>
			<ComparisonPerfectFor perfectFor={comparisons.uptimerobot!.perfectFor!} />
		</BandPage>
	),
} satisfies Stories;
