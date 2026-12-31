/**
 * Centered's refund policy as three plain rules, set right after the prices so nobody has to look
 * for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { combine, raw } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";

/** The refund rules, one per plan, each with the window it runs. */
const REFUNDS = [
	{
		window: "30 days",
		plan: "Self-paced",
		rule: "Ask within 30 days of buying for a full refund, however many lessons you watched.",
	},
	{
		window: "Until week 3",
		plan: "Cohort",
		rule: "Full refund until the third Thursday. After that, move to the next cohort for free instead.",
	},
	{
		window: "Per seat",
		plan: "Team seats",
		rule: "Seats nobody has opened are refunded at any time; opened seats follow the 30-day rule.",
	},
] as const;

/** Container the refunds grid queries. */
const REFUND_GRID = "course-refunds";

/**
 * The refund policy: three rules, one per plan, each led by its window.
 *
 * @returns The render function producing the band.
 */
export function CourseRefunds() {
	return () => (
		<LandingSection id="refunds" tone="tinted" spacing="compact" mix={[renderNearView(410, 840)]}>
			<div mix={[container(REFUND_GRID), raw({ display: "grid", gap: "2rem" })]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>Refunds</LandingHeader.Eyebrow>
					<LandingHeader.Title>If it is not for you, you get your money back</LandingHeader.Title>
					<LandingHeader.Description>
						Written plainly, so you know before you buy. Email us; nobody asks why.
					</LandingHeader.Description>
				</LandingHeader>
				<ul
					mix={[
						combine([
							raw({
								listStyle: "none",
								margin: "0",
								padding: "0",
								display: "grid",
								gap: "1rem",
								gridTemplateColumns: "minmax(0, 1fr)",
							}),
							at("md", REFUND_GRID, raw({ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" })),
						]),
					]}
				>
					{REFUNDS.map((refund) => (
						<li
							key={refund.plan}
							mix={[
								raw({
									display: "grid",
									gap: "0.5rem",
									alignContent: "start",
									padding: "1.25rem",
									borderRadius: "var(--ui-landing-card-radius-outer)",
									boxShadow: "inset 0 0 0 1px var(--ui-landing-hairline)",
								}),
							]}
						>
							<span
								mix={[
									raw({
										fontFamily: "var(--ui-font-display)",
										fontWeight: "700",
										fontSize: "1.5rem",
										letterSpacing: "-0.02em",
										color: "var(--ui-brand-fg)",
									}),
								]}
							>
								{refund.window}
							</span>
							<span mix={[raw({ fontWeight: "600", color: "var(--ui-neutral-fg-emphasis)" })]}>
								{refund.plan}
							</span>
							<span mix={[raw({ color: "var(--ui-neutral-fg)", textWrap: "pretty" })]}>
								{refund.rule}
							</span>
						</li>
					))}
				</ul>
			</div>
		</LandingSection>
	);
}
