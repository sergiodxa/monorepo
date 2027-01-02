/**
 * Keel's sticky bar: the logo, the page's chapters as in-page links, sign-in and the
 * primary action. Below the `xl` container the links move into the header's phone sheet,
 * which closes itself when a link scrolls the page to its chapter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fg } from "@sdxc/u/color";
import { DialogDismiss } from "@sdxc/ui";
import { SiteHeader } from "@sdxc/ui/landing";

import { KeelLogo } from "~/resources/views/demos/keel/marks";

/**
 * Renders the bar. Five links and both actions fit beside the logo from the `xl`
 * container; below it the sheet carries them, so no label ever wraps in the bar. Each link
 * lands on a chapter of this page, in reading order.
 *
 * @returns The render function producing the header.
 */
export function SaasHeader() {
	return () => (
		<SiteHeader collapseAt="xl">
			<SiteHeader.Brand>
				<a href="#top" aria-label="Keel home" mix={[fg("neutral.emphasis")]}>
					<KeelLogo />
				</a>
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<SiteHeader.Link href="#product">Product</SiteHeader.Link>
				<SiteHeader.Link href="#workflow">Workflow</SiteHeader.Link>
				<SiteHeader.Link href="#platform">Platform</SiteHeader.Link>
				<SiteHeader.Link href="#changelog">Changelog</SiteHeader.Link>
				<SiteHeader.Link href="#pricing">Pricing</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>
				<SiteHeader.Action href="#pricing">Sign in</SiteHeader.Action>
				<SiteHeader.Action href="#start" variant="primary">
					Start free
				</SiteHeader.Action>
			</SiteHeader.Actions>
			<SiteHeader.Sheet>
				<DialogDismiss />
			</SiteHeader.Sheet>
		</SiteHeader>
	);
}
