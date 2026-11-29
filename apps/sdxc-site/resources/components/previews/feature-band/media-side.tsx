/**
 * Live example for a split `FeatureBand` that leads with media: writing `FeatureBand.Media`
 * before `FeatureBand.Copy` puts the shot first, and `lean="copy"` widens the copy track.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { HeadingScope } from "@sdxc/ui";
import { FeatureBand, LandingHeader, ProductFrame } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<FeatureBand layout="split" lean="copy">
	<FeatureBand.Media>
		<ProductFrame>…</ProductFrame>
	</FeatureBand.Media>
	<FeatureBand.Copy>
		<LandingHeader>
			<LandingHeader.Eyebrow>Reader</LandingHeader.Eyebrow>
			<LandingHeader.Title>A queue that stays with you</LandingHeader.Title>
			<LandingHeader.Description>
				Articles, PDFs and feeds land in one place, ready on every device.
			</LandingHeader.Description>
		</LandingHeader>
		<ul>
			<li>Save from the browser or a share sheet</li>
			<li>Listen when you cannot look</li>
			<li>Highlights sync as you go</li>
		</ul>
	</FeatureBand.Copy>
</FeatureBand>`;

/** What the preview registry reads: the title, the source to show, and the band to draw. */
export default {
	title: "Split with media on the start",
	code: CODE,
	viewports: true,
	render: () => (
		<HeadingScope>
			<FeatureBand layout="split" lean="copy">
				<FeatureBand.Media>
					<ProductFrame>
						<ProductFrame.Chrome>
							<ProductFrame.Lights />
							<ProductFrame.Title>Queue</ProductFrame.Title>
							<ProductFrame.Url>reader.example.com</ProductFrame.Url>
						</ProductFrame.Chrome>
						<ProductFrame.Body>
							<ul mix={[raw({ listStyle: "none" }), m(0), p(0)]}>
								{["The long article", "A PDF on flights", "Three feeds"].map((item) => (
									<li
										key={item}
										mix={[
											vstack({ gap: 0.5, align: "start" }),
											p(3.5, 5),
											raw({
												borderBlockEnd: "1px solid var(--ui-landing-hairline)",
											}),
										]}
									>
										<span mix={[text("sm"), weight("semibold"), fg("neutral.emphasis")]}>
											{item}
										</span>
										<span mix={[text("xs"), fg("neutral.muted")]}>Saved · unread</span>
									</li>
								))}
							</ul>
						</ProductFrame.Body>
					</ProductFrame>
				</FeatureBand.Media>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>Reader</LandingHeader.Eyebrow>
						<LandingHeader.Title>A queue that stays with you</LandingHeader.Title>
						<LandingHeader.Description>
							Articles, PDFs and feeds land in one place, ready on every device.
						</LandingHeader.Description>
					</LandingHeader>
					<ul>
						<li>Save from the browser or a share sheet</li>
						<li>Listen when you cannot look</li>
						<li>Highlights sync as you go</li>
					</ul>
				</FeatureBand.Copy>
			</FeatureBand>
		</HeadingScope>
	),
};
