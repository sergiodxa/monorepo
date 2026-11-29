/**
 * The book page's masthead: the wordmark, the page's sections and a buy button. Below the
 * `xl` container the sections move into the header's phone sheet, which closes itself
 * when a reader follows one of its in-page links.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DialogDismiss } from "@sdxc/ui";
import { SiteHeader } from "@sdxc/ui/landing";

import BookLogo from "~/resources/views/demos/the-measure/logo";

/**
 * Renders the bar with its inline sections, in page order, from the `xl` container, where
 * five links, the wordmark and the button fit on one line at their natural widths.
 *
 * @returns The render function producing the header.
 */
export default function BookHeader() {
	return () => (
		<SiteHeader
			navLabel="Sections"
			menuLabel="Open the section menu"
			closeLabel="Close the section menu"
			collapseAt="xl"
		>
			<SiteHeader.Brand>
				<BookLogo />
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<SiteHeader.Link href="#sample">Free chapter</SiteHeader.Link>
				<SiteHeader.Link href="#contents">Contents</SiteHeader.Link>
				<SiteHeader.Link href="#author">Author</SiteHeader.Link>
				<SiteHeader.Link href="#reviews">Reviews</SiteHeader.Link>
				<SiteHeader.Link href="#pricing">Pricing</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>
				<SiteHeader.Action href="#pricing" variant="primary">
					Buy the book
				</SiteHeader.Action>
			</SiteHeader.Actions>
			<SiteHeader.Sheet>
				<DialogDismiss />
			</SiteHeader.Sheet>
		</SiteHeader>
	);
}
