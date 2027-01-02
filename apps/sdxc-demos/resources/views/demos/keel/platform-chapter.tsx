/**
 * The third numbered chapter of Keel's page: the parts of the product, each cell led by a small
 * scene of it at work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { HeadingScope } from "@sdxc/ui";
import { Bento, LandingHeader, Rails } from "@sdxc/ui/landing";

import {
	CurrencyScene,
	PortalScene,
	RecognitionScene,
	TaxScene,
	WebhookScene,
} from "~/resources/views/demos/keel/bento-media";
import { renderNearView } from "~/resources/views/demos/near-view";

/**
 * Chapter 03, the platform: a split chapter header over five bento cells, each led by a
 * product scene. Five cells over three columns leave the last one spanning two.
 *
 * @returns The render function producing the chapter.
 */
export function PlatformChapter() {
	return () => (
		<Rails id="platform" ruled marks="corners" mix={[renderNearView(1145)]}>
			<HeadingScope level={2}>
				<LandingHeader layout="split">
					<LandingHeader.Eyebrow>03 / Platform</LandingHeader.Eyebrow>
					<LandingHeader.Title>Everything after the meter</LandingHeader.Title>
					<LandingHeader.Description>
						The parts of billing nobody wants to build twice,{" "}
						<strong>shipped and maintained</strong> so your team works on the product.
					</LandingHeader.Description>
				</LandingHeader>
				<Bento columns={3}>
					<Bento.Cell>
						<Bento.Media>
							<PortalScene />
						</Bento.Media>
						<Bento.Title>A portal customers run</Bento.Title>
						<Bento.Body>
							Customers check usage, change plans and download invoices on a page with{" "}
							<strong>your logo and domain</strong>.
						</Bento.Body>
					</Bento.Cell>
					<Bento.Cell>
						<Bento.Media>
							<TaxScene />
						</Bento.Media>
						<Bento.Title>Tax in 60 countries</Bento.Title>
						<Bento.Body>
							Rates follow the customer's address and update when the law does, with{" "}
							<strong>filing-ready reports</strong> each quarter.
						</Bento.Body>
					</Bento.Cell>
					<Bento.Cell>
						<Bento.Media>
							<CurrencyScene />
						</Bento.Media>
						<Bento.Title>Prices in 135 currencies</Bento.Title>
						<Bento.Body>
							Set a price per currency or convert at the day's rate, and{" "}
							<strong>settle in the one you report in</strong>.
						</Bento.Body>
					</Bento.Cell>
					<Bento.Cell>
						<Bento.Media>
							<WebhookScene />
						</Bento.Media>
						<Bento.Title>Webhooks for every change</Bento.Title>
						<Bento.Body>
							Signed deliveries with retries for 72 hours, and a log to{" "}
							<strong>replay any event</strong>.
						</Bento.Body>
					</Bento.Cell>
					<Bento.Cell>
						<Bento.Media>
							<RecognitionScene />
						</Bento.Media>
						<Bento.Title size="lg">Revenue recognition, built in</Bento.Title>
						<Bento.Body>
							Annual contracts and prepaid credits recognize day by day, so the ledger your auditor
							reads <strong>matches the invoices to the cent</strong>.
						</Bento.Body>
					</Bento.Cell>
				</Bento>
			</HeadingScope>
		</Rails>
	);
}
