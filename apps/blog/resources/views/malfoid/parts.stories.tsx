/**
 * The pieces the Malfoid sticker pages share: the header, the call to the App Store before and
 * after release, a sticker and a reply.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs, p } from "@sdxc/u/size";

import { malfoidBand } from "~/app/test/story-bands";
import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { AppStoreCall, MalfoidHeader, StickerImage } from "~/resources/views/malfoid/parts";

const SPANISH = LANDING_COPY["es-AR"];

export default {
	header: () => malfoidBand(<MalfoidHeader />),
	headerInSpanish: () => malfoidBand(<MalfoidHeader copy={SPANISH} />, "es-AR"),
	appStore: () => malfoidBand(<AppStoreCall href="https://apps.apple.com/app/example/id1" />),
	comingSoon: () => malfoidBand(<AppStoreCall href={null} />),
	sticker: () =>
		malfoidBand(
			<div mix={[p(4), maxIs("15rem")]}>
				<StickerImage id="smug" sizes="240px" eager />
			</div>,
		),
} satisfies Stories;
