/**
 * The conference page's bar: the mark, the page's sections and the ticket button. Below the
 * `xl` container the sections move into the phone sheet, which closes itself when a reader
 * follows one of its in-page links.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DialogDismiss } from "@sdxc/ui";
import { SiteHeader } from "@sdxc/ui/landing";

import ConferenceLogo from "~/resources/views/demos/overprint/logo";

/**
 * Renders the bar with its sections inline, in page order, from the `xl` container, where
 * six links, the mark and the button fit on one line.
 *
 * @returns The render function producing the header.
 */
export default function ConferenceHeader() {
	return () => (
		<SiteHeader
			id="overprint-header"
			navLabel="Sections"
			menuLabel="Open the section menu"
			closeLabel="Close the section menu"
			collapseAt="xl"
		>
			<SiteHeader.Brand>
				<ConferenceLogo />
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<SiteHeader.Link href="#schedule">Schedule</SiteHeader.Link>
				<SiteHeader.Link href="#speakers">Speakers</SiteHeader.Link>
				<SiteHeader.Link href="#venue">Venue</SiteHeader.Link>
				<SiteHeader.Link href="#tickets">Tickets</SiteHeader.Link>
				<SiteHeader.Link href="#talks">Past talks</SiteHeader.Link>
				<SiteHeader.Link href="#travel">Travel</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>
				<SiteHeader.Action href="#tickets" variant="primary">
					Get a ticket
				</SiteHeader.Action>
			</SiteHeader.Actions>
			<SiteHeader.Sheet>
				<DialogDismiss />
			</SiteHeader.Sheet>
		</SiteHeader>
	);
}
