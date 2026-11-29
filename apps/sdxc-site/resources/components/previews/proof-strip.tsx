/**
 * Live preview for `ProofStrip`: the ruled band after a hero, with a labelled row of
 * adopter wordmarks spread across the measure over three proof figures. A band is a
 * page-width surface, so it meets the frame's edges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { HeadingScope } from "@sdxc/ui";
import { LogoCloud, ProofStrip, StatStrip } from "@sdxc/ui/landing";

import { Wordmark, WORDMARKS } from "~/resources/components/demo-media";

/** The source the page shows, matching the markup below. */
const CODE = `<ProofStrip>
	<LogoCloud layout="spread" muted>
		<LogoCloud.Label>Trusted by on-call teams at</LogoCloud.Label>
		<LogoCloud.Marks>
			<img src={northwind} alt="Northwind" />
			<img src={voltage} alt="Voltage" />
			<img src={layerline} alt="Layerline" />
			<img src={fernway} alt="Fernway" />
			<img src={quadrant} alt="Quadrant" />
		</LogoCloud.Marks>
	</LogoCloud>
	<StatStrip>
		<StatStrip.Item>
			<StatStrip.Figure>4.2M</StatStrip.Figure>
			<StatStrip.Label>Checks run every day</StatStrip.Label>
		</StatStrip.Item>
		<StatStrip.Item>
			<StatStrip.Figure>6</StatStrip.Figure>
			<StatStrip.Label>Probe regions</StatStrip.Label>
		</StatStrip.Item>
		<StatStrip.Item>
			<StatStrip.Figure>38s</StatStrip.Figure>
			<StatStrip.Label>Median alert latency</StatStrip.Label>
		</StatStrip.Item>
	</StatStrip>
</ProofStrip>`;

/** What the preview registry reads: the source to show, and the band to draw. */
export default {
	code: CODE,
	viewports: true,
	render: () => (
		<HeadingScope>
			<ProofStrip>
				<LogoCloud layout="spread" muted>
					<LogoCloud.Label>Trusted by on-call teams at</LogoCloud.Label>
					<LogoCloud.Marks>
						{WORDMARKS.map((mark) => (
							<Wordmark key={mark.name} name={mark.name} glyph={mark.glyph} />
						))}
					</LogoCloud.Marks>
				</LogoCloud>
				<StatStrip>
					<StatStrip.Item>
						<StatStrip.Figure>4.2M</StatStrip.Figure>
						<StatStrip.Label>Checks run every day</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>6</StatStrip.Figure>
						<StatStrip.Label>Probe regions</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>38s</StatStrip.Figure>
						<StatStrip.Label>Median alert latency</StatStrip.Label>
					</StatStrip.Item>
				</StatStrip>
			</ProofStrip>
		</HeadingScope>
	),
};
