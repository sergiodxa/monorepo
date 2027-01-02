/**
 * Margin's header: the wordmark, the page's sections in reading order, and the sign-up.
 * Below the `lg` container the sections move into the phone sheet, which closes itself
 * when a reader follows one of its in-page links.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DialogDismiss } from "@sdxc/ui";
import { SiteHeader } from "@sdxc/ui/landing";

import MarginLogo from "~/resources/views/demos/margin/logo";

/**
 * Renders the bar with a stable id, so its sheet ids match between renders. Its links are
 * the page's sections, in page order.
 *
 * @returns The render function producing the header.
 */
export default function MarginHeader() {
	return () => (
		<SiteHeader
			id="margin-header"
			navLabel="Sections"
			menuLabel="Open the section menu"
			closeLabel="Close the section menu"
			collapseAt="lg"
		>
			<SiteHeader.Brand>
				<MarginLogo />
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<SiteHeader.Link href="#sources">How it works</SiteHeader.Link>
				<SiteHeader.Link href="#limits">Limits</SiteHeader.Link>
				<SiteHeader.Link href="#privacy">Privacy</SiteHeader.Link>
				<SiteHeader.Link href="#integrations">Integrations</SiteHeader.Link>
				<SiteHeader.Link href="#pricing">Pricing</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>
				<SiteHeader.Action href="/examples/margin/sign-up" variant="primary">
					Try it free
				</SiteHeader.Action>
			</SiteHeader.Actions>
			<SiteHeader.Sheet>
				<DialogDismiss />
			</SiteHeader.Sheet>
		</SiteHeader>
	);
}
