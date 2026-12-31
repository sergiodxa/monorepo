/**
 * A number with its two buttons, with and without help.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import StepperField from "~/resources/components/stepper-field";

const FIELD = {
	id: "timeout",
	name: "timeout_ms",
	label: "Connection Timeout",
	decrementLabel: "Decrease timeout",
	incrementLabel: "Increase timeout",
	min: 100,
	max: 60000,
	step: 100,
	defaultValue: 5000,
};

export default {
	usual: () => (
		<StepperField {...FIELD} description="How long to wait for a connection before timing out." />
	),
	withoutHelp: () => <StepperField {...FIELD} />,
} satisfies Stories;
