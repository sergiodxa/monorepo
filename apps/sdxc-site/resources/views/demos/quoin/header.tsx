/**
 * Quoin's masthead: the wordmark, the portfolio's sections and the one way to start a
 * project. Below the `lg` container the sections move into the header's phone sheet, which
 * closes itself when a reader follows one of its in-page links.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DialogDismiss } from "@sdxc/ui";
import { SiteHeader } from "@sdxc/ui/landing";

import StudioLogo from "~/resources/views/demos/quoin/logo";

/**
 * Renders the bar with its inline sections, in page order, from the `lg` container, where
 * five short links, the wordmark and the button share one line.
 *
 * @returns The render function producing the header.
 */
export default function StudioHeader() {
	return () => (
		<SiteHeader
			id="studio-header"
			navLabel="Sections"
			menuLabel="Open the section menu"
			closeLabel="Close the section menu"
			collapseAt="lg"
		>
			<SiteHeader.Brand>
				<StudioLogo />
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<SiteHeader.Link href="#work">Work</SiteHeader.Link>
				<SiteHeader.Link href="#clients">Clients</SiteHeader.Link>
				<SiteHeader.Link href="#process">Process</SiteHeader.Link>
				<SiteHeader.Link href="#people">People</SiteHeader.Link>
				<SiteHeader.Link href="#notes">Notes</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>
				<SiteHeader.Action href="#start" variant="primary">
					Start a project
				</SiteHeader.Action>
			</SiteHeader.Actions>
			<SiteHeader.Sheet>
				<DialogDismiss />
			</SiteHeader.Sheet>
		</SiteHeader>
	);
}
