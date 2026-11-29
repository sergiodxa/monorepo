/**
 * The custom band from the landing-page guide, built from the primitives the patterns use:
 * a tinted section, a header, and a split holding checked claims beside a terminal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { CtaGroup, LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import {
	CheckList,
	CheckRow,
	CodeStage,
	LandingHeader,
	LandingSection,
	Split,
} from "@sdxc/ui/landing";

/** What the guide demo registry reads: the band, drawn at a page's width. */
export default {
	viewports: true,
	render: () => (
		<>
			<LandingSection tone="tinted" ruled mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>Pricing</LandingHeader.Eyebrow>
					<LandingHeader.Title>Pay for what you watch</LandingHeader.Title>
					<LandingHeader.Description>
						One price per monitor, billed monthly.
					</LandingHeader.Description>
				</LandingHeader>
				<Split lean="copy">
					<Split.Copy>
						<CheckList>
							<CheckRow>Free for five monitors</CheckRow>
							<CheckRow>No card required</CheckRow>
						</CheckList>
						<CtaGroup>
							<LinkButton href="/examples/pricing" color="brand">
								Compare plans
							</LinkButton>
						</CtaGroup>
					</Split.Copy>
					<Split.Media>
						<CodeStage variant="terminal">
							<CodeStage.Header>
								<CodeStage.Title>~</CodeStage.Title>
							</CodeStage.Header>
							<CodeStage.Body>$ beacon monitors add https://api.example.com</CodeStage.Body>
						</CodeStage>
					</Split.Media>
				</Split>
			</LandingSection>
		</>
	),
};
