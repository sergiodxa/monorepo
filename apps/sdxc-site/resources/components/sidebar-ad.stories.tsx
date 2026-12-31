/**
 * Every tile the docs rail can show, one per surface it paints, at the width the rail gives it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import SidebarAd from "~/resources/components/sidebar-ad";
import { SIDEBAR_ADS } from "~/resources/content/ads";

/** One tile per surface, which is what changes a tile's look. */
const TILES = SIDEBAR_ADS.filter(
	(ad, index) => SIDEBAR_ADS.findIndex((other) => other.surface === ad.surface) === index,
);

export default {
	everySurface: () => (
		<div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
			{TILES.map((ad) => (
				<div key={ad.id} style={{ inlineSize: "14rem" }}>
					<SidebarAd ad={ad} />
				</div>
			))}
		</div>
	),
	everyTile: () => (
		<div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
			{SIDEBAR_ADS.map((ad) => (
				<div key={ad.id} style={{ inlineSize: "14rem" }}>
					<SidebarAd ad={ad} />
				</div>
			))}
		</div>
	),
} satisfies Stories;
