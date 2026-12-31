/**
 * The last band of Malfoid's landing: the App Store once more.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { mi } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";

import type { BandProps } from "~/resources/views/malfoid/landing/band";

import { AppStoreCall, inLocale, StickerImage } from "~/resources/views/malfoid/parts";
import routes from "~/routes/web";

/**
 * The closing call: Malfoid waving, a short invitation and the same App Store call as the hero.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Download(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<ClosingCta id="download" spacing="compact" tone="tinted" inset>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>
						<span mix={[raw({ display: "block", inlineSize: "8rem" }), mi("auto")]}>
							<StickerImage id="waving-hello" sizes="128px" decorative />
						</span>
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.closing.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.closing.description}</LandingHeader.Description>
					<LandingHeader.Actions>
						<span mix={[vstack({ gap: 4, align: "center" })]}>
							<AppStoreCall copy={t} />
							<Link
								href={inLocale(routes.malfoid.support.index.href(), t.locale)}
								mix={[text("sm")]}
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
