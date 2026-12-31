/**
 * Where someone is in a flow of steps: at the start, in the middle, with the done ones linking back,
 * and at the last.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StepIndicator } from "./step-indicator.js";

export default {
	firstStep: () => (
		<div style={{ maxInlineSize: "30rem" }}>
			<StepIndicator label="Transfer steps">
				<StepIndicator.Step number={1} state="current">
					Payee
				</StepIndicator.Step>
				<StepIndicator.Step number={2} state="upcoming">
					Amount
				</StepIndicator.Step>
				<StepIndicator.Step number={3} state="upcoming">
					Review
				</StepIndicator.Step>
			</StepIndicator>
		</div>
	),
	middleStep: () => (
		<div style={{ maxInlineSize: "30rem" }}>
			<StepIndicator label="Transfer steps">
				<StepIndicator.Step number={1} state="complete" href="/transfer/payee">
					Payee
				</StepIndicator.Step>
				<StepIndicator.Step number={2} state="current">
					Amount
				</StepIndicator.Step>
				<StepIndicator.Step number={3} state="upcoming">
					Review
				</StepIndicator.Step>
			</StepIndicator>
		</div>
	),
	fiveSteps: () => (
		<StepIndicator label="Checkout steps">
			<StepIndicator.Step number={1} state="complete" href="/checkout/address">
				Address
			</StepIndicator.Step>
			<StepIndicator.Step number={2} state="complete" href="/checkout/delivery">
				Delivery
			</StepIndicator.Step>
			<StepIndicator.Step number={3} state="complete" href="/checkout/gift">
				Gift options
			</StepIndicator.Step>
			<StepIndicator.Step number={4} state="complete" href="/checkout/payment">
				Payment
			</StepIndicator.Step>
			<StepIndicator.Step number={5} state="current">
				Review
			</StepIndicator.Step>
		</StepIndicator>
	),
} satisfies Stories;
