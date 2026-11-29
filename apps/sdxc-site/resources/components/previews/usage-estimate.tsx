/**
 * Live preview for `UsageEstimate`: a usage calculator for recorded hours, its GET form
 * beside the bill printed for the default 40 hours. The source also shows the live mode,
 * whose bill is a frame the page's route answers while the reader types.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { TextField } from "@sdxc/ui";
import { UsageEstimate } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<UsageEstimate>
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
			<UsageEstimate.Footnote>Everyone in the workspace reads the notes free.</UsageEstimate.Footnote>
		</UsageEstimate.Bill>
	</UsageEstimate.Sheet>
</UsageEstimate>

// Live: the bill is a frame the page's route answers for X-Remix-Target "pricing-bill"
// <UsageEstimate live={{ frame: "pricing-bill", src: "/?hours=40" }}>
// 	<UsageEstimate.Form action="#pricing">…</UsageEstimate.Form>
// 	<UsageEstimate.Sheet />
// </UsageEstimate>`;

/** What the preview registry reads: the source to show, and the calculator to draw. */
export default {
	code: CODE,
	render: () => (
		<UsageEstimate mix={[is("full")]}>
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
};
