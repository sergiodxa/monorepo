/**
 * The last band of Wakaba's landing: an invitation under the companions, and the App Store badge
 * once more.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { pbs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";

import { inLanguage } from "~/resources/content/wakaba/pages";
import { AppStoreCall, copyOf, Mascot } from "~/resources/views/wakaba/parts";
import routes from "~/routes/web";

/**
 * The closing call: the first stage of the tree, a calm invitation and the same App Store
 * call as the hero.
 *
 * @returns The render function producing the band.
 */
export function Download(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<ClosingCta id="download" spacing="compact" tone="tinted" inset>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>
						<CelebratingCompanions />
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.closing.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.closing.description}</LandingHeader.Description>
					<LandingHeader.Actions>
						<span mix={[vstack({ gap: 4, align: "center" })]}>
							<AppStoreCall />
							<Link
								href={inLanguage(routes.wakaba.support.index.href(), t.locale)}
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

/**
 * The four companions over the closing call: three celebrating and Aka Oni with folded arms,
 * waiting to see the first session before he cheers.
 *
 * @returns The render function producing the row.
 */
function CelebratingCompanions() {
	return () => (
		<span
			mix={[
				hstack({ gap: 0, align: "end", justify: "center" }),
				pbs(2),
				raw({ marginBlockEnd: "1rem" }),
			]}
		>
			<Mascot pose="kitsune-celebrate" size="sm" tilt={-8} />
			<Mascot pose="tanuki-celebrate" size="sm" tilt={4} />
			<Mascot pose="oni-checkpoint" size="sm" />
			<Mascot pose="tengu-celebrate" size="sm" tilt={8} />
		</span>
	);
}
