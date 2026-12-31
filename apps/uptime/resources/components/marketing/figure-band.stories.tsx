/**
 * Stories for the strip of figures under a hero: product facts, a symbol in place of a number
 * and a single figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage } from "~/app/test/stories-public";
import FigureBand from "~/resources/components/marketing/figure-band";

export default {
	"Product facts": () => (
		<BandPage>
			<FigureBand
				figures={[
					{ value: "7", label: "Monitor types" },
					{ value: "9", label: "Global regions" },
					{ value: "90", label: "Days of history" },
					{ value: "1min", label: "Minimum interval" },
				]}
			/>
		</BandPage>
	),
	"Symbol and long labels": () => (
		<BandPage>
			<FigureBand
				figures={[
					{ value: "∞", valueLabel: "Unlimited", label: "Team members on every plan" },
					{ value: "100,000", label: "Checks included every month" },
					{ value: "$5", label: "A month for the whole team" },
					{ value: "24/7", label: "Checks from nine regions" },
				]}
			/>
		</BandPage>
	),
	"One figure": () => (
		<BandPage>
			<FigureBand figures={[{ value: "$5", label: "A month" }]} />
		</BandPage>
	),
} satisfies Stories;
