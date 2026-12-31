/**
 * A calculator beside the bill it prints: one number to fill, and two with a longer bill.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories, StoryFrames } from "@sdxc/stories";

import { TextField } from "../components/text-field.js";

import { UsageEstimate } from "./usage-estimate.js";

/** What the longer bill charges for: the label, its arithmetic and its amount. */
const LINES = [
	["Workspace", "1 × $49.00", "$49.00"],
	["Checks past the first million", "3.2M × $0.40 per 1,000", "$1,280.00"],
	["SMS alerts", "850 × $0.05", "$42.50"],
	["Yearly plan", "15% off", "−$205.73"],
] as const;

/** What the recorded hours over the free ones cost. */
function HoursBill(handle: Handle<{ hours: number }>) {
	return () => {
		let paid = Math.max(0, handle.props.hours - 5);
		let price = `$${(paid * 0.36).toFixed(2)}`;
		return (
			<UsageEstimate.Bill>
				<UsageEstimate.Table aria-label="Estimated monthly bill">
					<UsageEstimate.Lines>
						<UsageEstimate.Line>
							<UsageEstimate.Label>
								Recorded hours<UsageEstimate.Detail>{paid} h × $0.36</UsageEstimate.Detail>
							</UsageEstimate.Label>
							<UsageEstimate.Amount>{price}</UsageEstimate.Amount>
						</UsageEstimate.Line>
					</UsageEstimate.Lines>
					<UsageEstimate.Total>
						<UsageEstimate.Label>Per month</UsageEstimate.Label>
						<UsageEstimate.Amount>{price}</UsageEstimate.Amount>
					</UsageEstimate.Total>
				</UsageEstimate.Table>
			</UsageEstimate.Bill>
		);
	};
}

/** The bill a live calculator loads again for each number typed. */
export const frames = {
	"/pricing": (url) => <HoursBill hours={Number(url.searchParams.get("hours"))} />,
} satisfies StoryFrames;

export default {
	oneNumber: () => (
		<UsageEstimate>
			<UsageEstimate.Form action="#pricing">
				<TextField type="number" name="hours" defaultValue="40">
					<TextField.Label>Recorded hours a month</TextField.Label>
				</TextField>
				<UsageEstimate.Submit>Estimate</UsageEstimate.Submit>
			</UsageEstimate.Form>
			<UsageEstimate.Sheet>
				<UsageEstimate.Bill>
					<UsageEstimate.Table aria-label="Estimated monthly bill">
						<UsageEstimate.Lines>
							<UsageEstimate.Line>
								<UsageEstimate.Label>
									Free hours<UsageEstimate.Detail>5 h × $0.00</UsageEstimate.Detail>
								</UsageEstimate.Label>
								<UsageEstimate.Amount>$0.00</UsageEstimate.Amount>
							</UsageEstimate.Line>
							<UsageEstimate.Line>
								<UsageEstimate.Label>
									Recorded hours<UsageEstimate.Detail>35 h × $0.36</UsageEstimate.Detail>
								</UsageEstimate.Label>
								<UsageEstimate.Amount>$12.60</UsageEstimate.Amount>
							</UsageEstimate.Line>
						</UsageEstimate.Lines>
						<UsageEstimate.Total>
							<UsageEstimate.Label>Per month</UsageEstimate.Label>
							<UsageEstimate.Amount>$12.60</UsageEstimate.Amount>
						</UsageEstimate.Total>
					</UsageEstimate.Table>
					<UsageEstimate.Footnote>
						Everyone in the workspace reads the notes free.
					</UsageEstimate.Footnote>
				</UsageEstimate.Bill>
			</UsageEstimate.Sheet>
		</UsageEstimate>
	),
	longBill: () => (
		<UsageEstimate>
			<UsageEstimate.Form action="#pricing">
				<TextField type="number" name="checks" defaultValue="4200000">
					<TextField.Label>Checks a month</TextField.Label>
				</TextField>
				<TextField type="number" name="sms" defaultValue="850">
					<TextField.Label>SMS alerts a month</TextField.Label>
				</TextField>
				<UsageEstimate.Submit>Estimate</UsageEstimate.Submit>
			</UsageEstimate.Form>
			<UsageEstimate.Sheet>
				<UsageEstimate.Bill>
					<UsageEstimate.Table aria-label="Estimated monthly bill">
						<UsageEstimate.Lines>
							{LINES.map(([label, detail, amount]) => (
								<UsageEstimate.Line key={label}>
									<UsageEstimate.Label>
										{label}
										<UsageEstimate.Detail>{detail}</UsageEstimate.Detail>
									</UsageEstimate.Label>
									<UsageEstimate.Amount>{amount}</UsageEstimate.Amount>
								</UsageEstimate.Line>
							))}
						</UsageEstimate.Lines>
						<UsageEstimate.Total>
							<UsageEstimate.Label>Per month</UsageEstimate.Label>
							<UsageEstimate.Amount>$1,165.77</UsageEstimate.Amount>
						</UsageEstimate.Total>
					</UsageEstimate.Table>
				</UsageEstimate.Bill>
			</UsageEstimate.Sheet>
		</UsageEstimate>
	),
	billFollowsTyping: () => (
		<UsageEstimate live={{ frame: "pricing-bill", src: "/pricing?hours=40" }}>
			<UsageEstimate.Form action="/pricing">
				<TextField type="number" name="hours" defaultValue="40">
					<TextField.Label>Recorded hours a month</TextField.Label>
				</TextField>
				<UsageEstimate.Submit>Estimate</UsageEstimate.Submit>
			</UsageEstimate.Form>
			<UsageEstimate.Sheet />
		</UsageEstimate>
	),
} satisfies Stories;
