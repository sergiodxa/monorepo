/**
 * The last band of Rooftree's page, where every download link lands: the store badges and the
 * desktop builds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MonitorIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { StoreBadges } from "~/resources/views/demos/rooftree/store-badges";

/**
 * The closing call on an inset brand panel: both store badges and the desktop download,
 * the last thing a reader sees before the footer.
 *
 * @returns The render function producing the band.
 */
export function Download() {
	return () => (
		<ClosingCta id="download" tone="brand" inset>
			<LandingHeader layout="center">
				<LandingHeader.Title>Bring everyone onto one list tonight</LandingHeader.Title>
				<LandingHeader.Description>
					Download it, invite the household with a link, and the next shop is already shared.
				</LandingHeader.Description>
				<LandingHeader.Actions>
					<StoreBadges align="center">
						<LinkButton href="#platforms" variant="surface" mix={[landingCtaChrome()]}>
							<MonitorIcon size={16} /> Mac & Windows
						</LinkButton>
					</StoreBadges>
				</LandingHeader.Actions>
			</LandingHeader>
		</ClosingCta>
	);
}
