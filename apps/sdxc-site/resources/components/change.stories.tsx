/**
 * How a count moved against the period before: up, down, level, new and still at nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import Change from "~/resources/components/change";

export default {
	up: () => <Change value={0.42} current={142} />,
	down: () => <Change value={-0.18} current={82} />,
	level: () => <Change value={0} current={100} />,
	fromNothing: () => <Change value={null} current={12} />,
	stillNothing: () => <Change value={null} current={0} />,
} satisfies Stories;
