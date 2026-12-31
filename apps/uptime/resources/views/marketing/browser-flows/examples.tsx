/**
 * Three flows a reader can paste, in tabs, over a card saying what each one proves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { AppWindowIcon, LogInIcon, ShoppingCartIcon } from "@sdxc/icons";
import { mbs } from "@sdxc/u/size";
import { tabSize } from "@sdxc/u/typography";
import { viewReveal } from "@sdxc/ui/animations";
import { CodeStage, Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { BROWSER_FLOW_EXAMPLES, browserFlowsPage } from "~/resources/content/browser-flows";

/** The icon each example card leads with, keyed like the examples themselves. */
const EXAMPLE_ICONS = {
	signIn: <LogInIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
	checkout: <ShoppingCartIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
	spa: <AppWindowIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
} as const;

/** Renders the examples in the order their content lists them. */
export default function BrowserFlowsExamples() {
	return () => {
		return (
			<LandingSection id="examples" mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{browserFlowsPage.examples.badge}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{browserFlowsPage.examples.title}</LandingHeader.Title>
					<LandingHeader.Description>
						{browserFlowsPage.examples.description}
					</LandingHeader.Description>
				</LandingHeader>
				<CodeStage id="browser-flow-examples" variant="code" name="browser-flow-examples">
					<CodeStage.Header>
						<CodeStage.Tabs>
							{BROWSER_FLOW_EXAMPLES.map((example, index) => (
								<CodeStage.Tab value={example.key} defaultChecked={index === 0}>
									{example.tab}
								</CodeStage.Tab>
							))}
						</CodeStage.Tabs>
					</CodeStage.Header>
					<CodeStage.Panels>
						{BROWSER_FLOW_EXAMPLES.map((example) => (
							<CodeStage.Panel value={example.key} mix={[tabSize()]}>
								{example.source}
							</CodeStage.Panel>
						))}
					</CodeStage.Panels>
				</CodeStage>
				<Feature.Grid columns={3} mix={[mbs(8)]}>
					{BROWSER_FLOW_EXAMPLES.map((example) => (
						<Feature key={example.key}>
							<Feature.Icon tone="brand">{EXAMPLE_ICONS[example.key]}</Feature.Icon>
							<Feature.Title>{example.title}</Feature.Title>
							<Feature.Description>{example.description}</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
