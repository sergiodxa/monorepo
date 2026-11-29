/**
 * Live preview for `PricingBand`: three uptime plans with the middle one featured, which
 * inverts and reads first when the band is narrow. A band is a page-width surface, so it
 * meets the frame's edges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Badge, HeadingScope, LinkButton } from "@sdxc/ui";
import { CheckList, CheckRow, LandingHeader, PricingBand } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<PricingBand>
	<LandingHeader>
		<LandingHeader.Eyebrow>Pricing</LandingHeader.Eyebrow>
		<LandingHeader.Title>Plans that grow with your pager</LandingHeader.Title>
		<LandingHeader.Description>
			Every plan checks from six regions. Pay for <strong>more monitors and faster checks</strong>,
			never for seats.
		</LandingHeader.Description>
	</LandingHeader>
	<PricingBand.Plans>
		<PricingBand.Plan>
			<PricingBand.PlanHeader>
				<PricingBand.Name>Hobby</PricingBand.Name>
			</PricingBand.PlanHeader>
			<PricingBand.Price>
				$0<PricingBand.Period>/month</PricingBand.Period>
			</PricingBand.Price>
			<PricingBand.Description>For side projects and a personal status page.</PricingBand.Description>
			<CheckList>
				<CheckRow>Five monitors</CheckRow>
				<CheckRow>Five-minute checks</CheckRow>
				<CheckRow>Email alerts</CheckRow>
				<CheckRow>One public status page</CheckRow>
			</CheckList>
			<PricingBand.Action>
				<LinkButton href="/examples/signup" color="neutral" variant="surface">
					Start for free
				</LinkButton>
			</PricingBand.Action>
		</PricingBand.Plan>
		<PricingBand.Plan featured>
			<PricingBand.PlanHeader>
				<PricingBand.Name>Team</PricingBand.Name>
				<Badge color="brand">Most popular</Badge>
			</PricingBand.PlanHeader>
			<PricingBand.Price>
				$29<PricingBand.Period>/month</PricingBand.Period>
			</PricingBand.Price>
			<PricingBand.Description>
				For a product team that shares the on-call rotation.
			</PricingBand.Description>
			<CheckList>
				<CheckRow>Fifty monitors</CheckRow>
				<CheckRow>Thirty-second checks</CheckRow>
				<CheckRow>Slack, SMS and webhook alerts</CheckRow>
				<CheckRow>Status pages on your own domain</CheckRow>
				<CheckRow>Ninety days of response history</CheckRow>
			</CheckList>
			<PricingBand.Action>
				<LinkButton href="/examples/signup?plan=team" color="brand">
					Start a 14-day trial
				</LinkButton>
			</PricingBand.Action>
		</PricingBand.Plan>
		<PricingBand.Plan>
			<PricingBand.PlanHeader>
				<PricingBand.Name>Business</PricingBand.Name>
			</PricingBand.PlanHeader>
			<PricingBand.Price>
				$99<PricingBand.Period>/month</PricingBand.Period>
			</PricingBand.Price>
			<PricingBand.Description>
				For companies with an uptime promise in their contracts.
			</PricingBand.Description>
			<CheckList>
				<CheckRow>Two hundred monitors</CheckRow>
				<CheckRow>Ten-second checks</CheckRow>
				<CheckRow>Escalation policies and schedules</CheckRow>
				<CheckRow>SLA reports every month</CheckRow>
				<CheckRow>SAML single sign-on</CheckRow>
			</CheckList>
			<PricingBand.Action>
				<LinkButton href="/examples/pricing" color="neutral" variant="surface">
					Talk to sales
				</LinkButton>
			</PricingBand.Action>
		</PricingBand.Plan>
	</PricingBand.Plans>
</PricingBand>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	viewports: true,
	render: () => (
		<HeadingScope>
			<PricingBand>
				<LandingHeader>
					<LandingHeader.Eyebrow>Pricing</LandingHeader.Eyebrow>
					<LandingHeader.Title>Plans that grow with your pager</LandingHeader.Title>
					<LandingHeader.Description>
						Every plan checks from six regions. Pay for{" "}
						<strong>more monitors and faster checks</strong>, never for seats.
					</LandingHeader.Description>
				</LandingHeader>
				<PricingBand.Plans>
					<PricingBand.Plan>
						<PricingBand.PlanHeader>
							<PricingBand.Name>Hobby</PricingBand.Name>
						</PricingBand.PlanHeader>
						<PricingBand.Price>
							$0<PricingBand.Period>/month</PricingBand.Period>
						</PricingBand.Price>
						<PricingBand.Description>
							For side projects and a personal status page.
						</PricingBand.Description>
						<CheckList>
							<CheckRow>Five monitors</CheckRow>
							<CheckRow>Five-minute checks</CheckRow>
							<CheckRow>Email alerts</CheckRow>
							<CheckRow>One public status page</CheckRow>
						</CheckList>
						<PricingBand.Action>
							<LinkButton href="/examples/signup" color="neutral" variant="surface">
								Start for free
							</LinkButton>
						</PricingBand.Action>
					</PricingBand.Plan>
					<PricingBand.Plan featured>
						<PricingBand.PlanHeader>
							<PricingBand.Name>Team</PricingBand.Name>
							<Badge color="brand">Most popular</Badge>
						</PricingBand.PlanHeader>
						<PricingBand.Price>
							$29<PricingBand.Period>/month</PricingBand.Period>
						</PricingBand.Price>
						<PricingBand.Description>
							For a product team that shares the on-call rotation.
						</PricingBand.Description>
						<CheckList>
							<CheckRow>Fifty monitors</CheckRow>
							<CheckRow>Thirty-second checks</CheckRow>
							<CheckRow>Slack, SMS and webhook alerts</CheckRow>
							<CheckRow>Status pages on your own domain</CheckRow>
							<CheckRow>Ninety days of response history</CheckRow>
						</CheckList>
						<PricingBand.Action>
							<LinkButton href="/examples/signup?plan=team" color="brand">
								Start a 14-day trial
							</LinkButton>
						</PricingBand.Action>
					</PricingBand.Plan>
					<PricingBand.Plan>
						<PricingBand.PlanHeader>
							<PricingBand.Name>Business</PricingBand.Name>
						</PricingBand.PlanHeader>
						<PricingBand.Price>
							$99<PricingBand.Period>/month</PricingBand.Period>
						</PricingBand.Price>
						<PricingBand.Description>
							For companies with an uptime promise in their contracts.
						</PricingBand.Description>
						<CheckList>
							<CheckRow>Two hundred monitors</CheckRow>
							<CheckRow>Ten-second checks</CheckRow>
							<CheckRow>Escalation policies and schedules</CheckRow>
							<CheckRow>SLA reports every month</CheckRow>
							<CheckRow>SAML single sign-on</CheckRow>
						</CheckList>
						<PricingBand.Action>
							<LinkButton href="/examples/pricing" color="neutral" variant="surface">
								Talk to sales
							</LinkButton>
						</PricingBand.Action>
					</PricingBand.Plan>
				</PricingBand.Plans>
			</PricingBand>
		</HeadingScope>
	),
};
