/**
 * Live example for a timeline `FeatureBand`: one incident from the first failed probe to
 * the all-clear, each step carrying a `meta` timestamp on the rule.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { HeadingScope } from "@sdxc/ui";
import { FeatureBand, LandingHeader, StepList } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<FeatureBand layout="timeline" tone="tinted">
	<LandingHeader>
		<LandingHeader.Eyebrow>Incident timeline</LandingHeader.Eyebrow>
		<LandingHeader.Title>One incident, start to finish</LandingHeader.Title>
		<LandingHeader.Description>
			Seventeen minutes from the first 503 to the all-clear on the status page.
		</LandingHeader.Description>
	</LandingHeader>
	<FeatureBand.Body>
	<StepList.Item>
		<StepList.Meta>14:02 UTC</StepList.Meta>
		<StepList.Title>Checkout starts failing</StepList.Title>
		<StepList.Body>…</StepList.Body>
	</StepList.Item>
	<StepList.Item>
		<StepList.Meta>14:04 UTC</StepList.Meta>
		<StepList.Title>Ana acknowledges</StepList.Title>
		<StepList.Body>…</StepList.Body>
	</StepList.Item>
	…
	</FeatureBand.Body>
</FeatureBand>`;

/** What the preview registry reads: the title, the source to show, and the band to draw. */
export default {
	title: "Timeline of one incident",
	code: CODE,
	viewports: true,
	render: () => (
		<HeadingScope>
			<FeatureBand layout="timeline" tone="tinted">
				<LandingHeader>
					<LandingHeader.Eyebrow>Incident timeline</LandingHeader.Eyebrow>
					<LandingHeader.Title>One incident, start to finish</LandingHeader.Title>
					<LandingHeader.Description>
						Seventeen minutes from the first 503 to the all-clear on the status page.
					</LandingHeader.Description>
				</LandingHeader>
				<FeatureBand.Body>
					<StepList.Item>
						<StepList.Meta>14:02 UTC</StepList.Meta>
						<StepList.Title>Checkout starts failing</StepList.Title>
						<StepList.Body>
							Probes in eu-west and us-east both see <strong>503s from checkout</strong>, so the
							failure is confirmed three seconds after the first one.
						</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Meta>14:04 UTC</StepList.Meta>
						<StepList.Title>Ana acknowledges</StepList.Title>
						<StepList.Body>
							The page carries the failing regions, the response body and the deploy that went out
							at 13:58, so Ana starts with <strong>the likely cause</strong>.
						</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Meta>14:11 UTC</StepList.Meta>
						<StepList.Title>Status page updated</StepList.Title>
						<StepList.Body>
							Customers on the status page see “Checkout is failing for some card payments” and can
							subscribe to updates.
						</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Meta>14:19 UTC</StepList.Meta>
						<StepList.Title>Back to green</StepList.Title>
						<StepList.Body>
							The rollback lands, all six regions pass, and subscribers get the all-clear with the
							incident’s duration.
						</StepList.Body>
					</StepList.Item>
				</FeatureBand.Body>
			</FeatureBand>
		</HeadingScope>
	),
};
