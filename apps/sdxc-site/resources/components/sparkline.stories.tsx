/**
 * A table cell's drawing of the last month: a climbing series, one that never moved and one with a
 * single day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { storySeries } from "~/app/test/stats-stories";
import Sparkline from "~/resources/components/sparkline";

export default {
	climbing: () => <Sparkline label="Downloads per day" values={storySeries(120).slice(-30)} />,
	allZero: () => (
		<Sparkline label="Downloads per day" values={Array.from({ length: 30 }, () => 0)} />
	),
} satisfies Stories;
