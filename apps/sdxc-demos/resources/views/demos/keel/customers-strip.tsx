/**
 * The marks of the companies that bill with Keel, right under the hero, where a buyer looks for
 * who else trusts it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LogoCloud, Rails } from "@sdxc/ui/landing";

import { CUSTOMERS, CustomerMark } from "~/resources/views/demos/keel/marks";

/**
 * The customers: six marks in a ruled grid, the first column of the page's rails.
 *
 * @returns The render function producing the strip.
 */
export function CustomersStrip() {
	return () => (
		<Rails ruled marks="corners" spacing="compact">
			<LogoCloud layout="ruled" muted>
				<LogoCloud.Label>Billing for API-first companies like</LogoCloud.Label>
				<LogoCloud.Marks>
					{CUSTOMERS.map((customer) => (
						<CustomerMark key={customer.name} name={customer.name} glyph={customer.glyph} />
					))}
				</LogoCloud.Marks>
			</LogoCloud>
		</Rails>
	);
}
