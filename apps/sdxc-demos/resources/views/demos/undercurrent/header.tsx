/**
 * Undercurrent's masthead bar: the wordmark, the page's sections and a subscribe button.
 * Below the `xl` container the sections move into the header's phone sheet, which closes
 * itself when a reader follows one of its in-page links.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { DialogDismiss } from "@sdxc/ui";
import { SiteHeader } from "@sdxc/ui/landing";

import UndercurrentLogo from "~/resources/views/demos/undercurrent/logo";

/**
 * Renders the bar a little wider than the letter, like a letterhead, so four sections, the
 * wordmark and the button fit on one line from the `xl` container; membership is linked from
 * the footer.
 *
 * @returns The render function producing the header.
 */
export default function NewsletterHeader() {
	return () => (
		<SiteHeader
			id="undercurrent-header"
			navLabel="Sections"
			menuLabel="Open the section menu"
			closeLabel="Close the section menu"
			collapseAt="xl"
			mix={[raw({ "--ui-landing-measure": "50rem" })]}
		>
			<SiteHeader.Brand>
				<UndercurrentLogo />
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<SiteHeader.Link href="#latest">Letter</SiteHeader.Link>
				<SiteHeader.Link href="#listen">Episodes</SiteHeader.Link>
				<SiteHeader.Link href="#archive">Archive</SiteHeader.Link>
				<SiteHeader.Link href="#host">About</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>
				<SiteHeader.Action href="#subscribe" variant="primary">
					Subscribe
				</SiteHeader.Action>
			</SiteHeader.Actions>
			<SiteHeader.Sheet>
				<DialogDismiss />
			</SiteHeader.Sheet>
		</SiteHeader>
	);
}
