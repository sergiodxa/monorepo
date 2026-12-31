/**
 * The wide photo that rests the reader between two sections of the about page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid } from "@sdxc/u/layout";
import { aspect, bleed, fit, m, pi, width } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import type { AboutPage } from "~/app/services/about-page";

/** A wide photo between two sections, with its caption. */
export function Feature(handle: Handle<{ photo: AboutPage["feature"] }>) {
	return () => {
		let { photo } = handle.props;
		return (
			<figure mix={[m(0), grid(), gap(3), bleed(4)]}>
				<img
					src={photo.src}
					alt={photo.alt}
					width={photo.width}
					height={photo.height}
					loading="lazy"
					mix={[
						width("100%"),
						aspect("widescreen"),
						rounded("xl"),
						shadow("md"),
						fit("cover"),
						raw({ display: "block" }),
					]}
				/>
				<figcaption mix={[pi(4), text("sm"), fg("neutral.muted")]}>{photo.caption}</figcaption>
			</figure>
		);
	};
}
