/**
 * The proof band from the landing-page guide: adopter marks over three figures. Wordmarks
 * beside a glyph stand in for the logo files the guide's snippet loads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LogoCloud, ProofStrip, StatStrip } from "@sdxc/ui/landing";

import { Wordmark, WORDMARKS } from "~/resources/components/demo-media";

/** What the guide demo registry reads: the band, drawn at a page's width. */
export default {
	viewports: true,
	render: () => (
		<>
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
		</>
	),
};
