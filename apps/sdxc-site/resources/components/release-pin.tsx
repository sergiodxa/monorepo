/**
 * The `latest-release` tag: a pin naming the newest dated release and linking to its
 * notes, so the landing page says the collection is alive in the version a reader
 * would pin. The page reads the release per request and binds it here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixOptions } from "@sdxc/markdown/remix";
import type { Handle } from "remix/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { motionSafe } from "@sdxc/u/responsive";
import { p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { font, text, weight } from "@sdxc/u/typography";
import { Frame } from "remix/component";

import type { Release } from "~/app/services/changelog";
import type { MarkdownProps } from "~/resources/components/markdown-props";

import routes from "~/routes/web";

/**
 * The pill both the loaded pin and its fallback draw, so the stored page and the frame
 * share one box and only the date appears when the newest release arrives.
 */
const PIN = [
	hstack({ gap: 2, align: "center" }),
	raw({ alignSelf: "flex-start", minBlockSize: "2rem" }),
	p(1, 3),
	rounded("full"),
	bg("brand.tint"),
	border({ color: "brand.border", width: 1, style: "solid" }),
	text("sm"),
	fg("brand"),
	transition("background-color"),
	when("&:hover", bg("brand.bg-tint-hover")),
	when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
	when("& svg", [raw({ flexShrink: "0" }), motionSafe(transition("transform"))]),
	when("&:hover svg", motionSafe(raw({ transform: "translateX(0.125rem)" }))),
];

namespace ReleasePin {
	export interface Props {
		release: Release;
	}
}

/**
 * Renders the pin as one link to the release's entry in the changelog. The version is
 * the release's date, so it is the only date the pin shows, set in mono as a reader
 * copies it into a manifest.
 */
export default function ReleasePin(handle: Handle<ReleasePin.Props>) {
	return () => {
		let { release } = handle.props;
		return (
			<a href={`${routes.docs.changelog.href()}#${release.version}`} mix={PIN}>
				<span mix={[weight("medium")]}>Latest release</span>
				<time dateTime={release.publishedAt} mix={[font("mono"), text("xs")]}>
					{release.version}
				</time>
				<ArrowRightIcon size={14} aria-hidden="true" />
			</a>
		);
	};
}

/**
 * The pin a stored page shows before the frame names a release. It keeps the pill and
 * the arrow, and leaves the date out, since that date is what the frame is for.
 */
export function ReleasePinFallback(_handle: Handle) {
	return () => (
		<a href={routes.docs.changelog.href()} mix={PIN}>
			<span mix={[weight("medium")]}>Latest release</span>
			<ArrowRightIcon size={14} aria-hidden="true" />
		</a>
	);
}

/**
 * The `latest-release` tag: a lazy frame, so a stored page holds a link to the changelog
 * and the browser loads the pin that names the newest release.
 *
 * @returns The tag's component, to spread over the page's component map.
 */
export function releaseTags(): NonNullable<RemixOptions["components"]> {
	return {
		"latest-release": function LatestRelease(_handle: Handle<MarkdownProps>) {
			return () => (
				<Frame src="/frames/latest-release" loading="lazy" fallback={<ReleasePinFallback />} />
			);
		},
	};
}
