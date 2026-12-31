/**
 * The last band of Encore's landing: the App Store once more.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { text } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";

import { inLanguage } from "~/config/encore";
import { AppStoreCall, copyOf, EncoreMark } from "~/resources/views/encore/parts";
import routes from "~/routes/web";

/**
 * The closing call: the app's burst over the campaign's last line and the same badge as the
 * hero, with the way to support.
 *
 * @returns The render function producing the band.
 */
export function Download(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<ClosingCta id="download" spacing="compact">
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>
						<span mix={[raw({ display: "inline-flex", color: "var(--encore-gold)" })]}>
							<EncoreMark size={44} />
						</span>
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.closing.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.closing.description}</LandingHeader.Description>
					<LandingHeader.Actions>
						<span mix={[vstack({ gap: 4, align: "center" })]}>
							<AppStoreCall />
							<Link
								href={inLanguage(routes.encore.support.index.href(), t.locale)}
								mix={[text("sm"), raw({ color: "var(--encore-gold)" })]}
							>
								{t.closing.support}
							</Link>
						</span>
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
		);
	};
}
