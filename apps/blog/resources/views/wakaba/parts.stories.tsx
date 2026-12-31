/**
 * The pieces Wakaba's pages share: the header, the call to the App Store before and after
 * release, a framed screenshot and the characters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { flexWrap, hstack } from "@sdxc/u/layout";
import { maxIs, p } from "@sdxc/u/size";

import { wakabaBand } from "~/app/test/story-bands";
import { WakabaHeader } from "~/resources/views/wakaba/chrome";
import { AppStoreCall, Mascot, Phone } from "~/resources/views/wakaba/parts";

export default {
	header: () => wakabaBand(<WakabaHeader />),
	headerInSpanish: () => wakabaBand(<WakabaHeader />, "es-AR"),
	appStore: () => wakabaBand(<AppStoreCall href="https://apps.apple.com/app/example/id1" />),
	comingSoon: () => wakabaBand(<AppStoreCall href={null} />, "es-AR"),
	phone: () =>
		wakabaBand(
			<div mix={[p(4), maxIs("18rem")]}>
				<Phone screen="path-progress" eager />
			</div>,
		),
	mascots: () =>
		wakabaBand(
			<div mix={[hstack({ gap: 4, align: "end" }), flexWrap("wrap"), p(4)]}>
				<Mascot pose="kitsune-wave" size="sm" />
				<Mascot pose="tanuki-applause" />
				<Mascot pose="oni-correction" size="lg" tilt={-4} />
				<Mascot pose="tengu-teaching" size="lg" />
			</div>,
		),
} satisfies Stories;
