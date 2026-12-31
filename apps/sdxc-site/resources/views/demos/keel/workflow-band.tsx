/**
 * The second numbered chapter of Keel's page: a billing month followed step by step, on the dark
 * panel that breaks the ruled column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { FeatureBand, LandingHeader, TabbedStage } from "@sdxc/ui/landing";

import {
	InvoicePanel,
	MetersPanel,
	PricePanel,
	RecoveryPanel,
} from "~/resources/views/demos/keel/product-panels";
import { renderNearView } from "~/resources/views/demos/near-view";

/**
 * Chapter 02, the workflow: a vertical stage on a near-black inset panel, one product
 * screen per step of a billing month, switched by native radios.
 *
 * @returns The render function producing the band.
 */
export function WorkflowBand() {
	return () => (
		<FeatureBand
			id="workflow"
			mix={[renderNearView(560, 855)]}
			layout="stage"
			tone="inverse"
			inset
			stageLabel="A billing month in Keel"
		>
			<LandingHeader>
				<LandingHeader.Eyebrow>02 / Workflow</LandingHeader.Eyebrow>
				<LandingHeader.Title>From raw events to paid invoices</LandingHeader.Title>
				<LandingHeader.Description>
					Four steps run on their own every month, and you can inspect each one{" "}
					<strong>before a customer sees it</strong>.
				</LandingHeader.Description>
			</LandingHeader>
			<FeatureBand.Body>
				<TabbedStage.Item value="meter" defaultChecked>
					<TabbedStage.Tab>
						<TabbedStage.Label>Meter the usage</TabbedStage.Label>
						<TabbedStage.Description>
							Events stream into meters that count, sum or take the peak, per customer and per day.
						</TabbedStage.Description>
					</TabbedStage.Tab>
					<TabbedStage.Panel>
						<MetersPanel />
					</TabbedStage.Panel>
				</TabbedStage.Item>
				<TabbedStage.Item value="price">
					<TabbedStage.Tab>
						<TabbedStage.Label>Price it on any plan</TabbedStage.Label>
						<TabbedStage.Description>
							Flat, tiered, graduated or committed spend with overages. Preview a plan on{" "}
							<strong>last month's real usage</strong> before you publish it.
						</TabbedStage.Description>
					</TabbedStage.Tab>
					<TabbedStage.Panel>
						<PricePanel />
					</TabbedStage.Panel>
				</TabbedStage.Item>
				<TabbedStage.Item value="invoice">
					<TabbedStage.Tab>
						<TabbedStage.Label>Send the invoice</TabbedStage.Label>
						<TabbedStage.Description>
							Invoices finalize on the first with tax, currency and every line itemized, then go out
							by email and API.
						</TabbedStage.Description>
					</TabbedStage.Tab>
					<TabbedStage.Panel>
						<InvoicePanel />
					</TabbedStage.Panel>
				</TabbedStage.Item>
				<TabbedStage.Item value="collect">
					<TabbedStage.Tab>
						<TabbedStage.Label>Collect what's owed</TabbedStage.Label>
						<TabbedStage.Description>
							A declined card retries on the customer's payday and sends one reminder, never a
							flood.
						</TabbedStage.Description>
					</TabbedStage.Tab>
					<TabbedStage.Panel>
						<RecoveryPanel />
					</TabbedStage.Panel>
				</TabbedStage.Item>
			</FeatureBand.Body>
		</FeatureBand>
	);
}
