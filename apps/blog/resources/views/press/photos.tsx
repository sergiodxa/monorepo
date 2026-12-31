/**
 * The press kit's photos: each on a card with its size, its format and its download.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { flexWrap, gap, grid, gridTemplate, hstack, repeat } from "@sdxc/u/layout";
import { aspect, m, p, width } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";

import type { PressKit } from "~/app/services/press-kit";

import { Section } from "~/resources/views/press/section";

/** A photo with its size and a download link that saves the original file. */
function PhotoCard(handle: Handle<{ photo: PressKit.Photo; download: string }>) {
	return () => {
		let { photo, download } = handle.props;
		let filename = `sergio-xalambri-${photo.label.toLowerCase().replace(/\s+/g, "-")}.${photo.format.toLowerCase()}`;

		return (
			<figure
				mix={[
					m(0),
					grid(),
					gap(3),
					p(3),
					rounded("lg"),
					border({ width: 1, color: "neutral" }),
					bg("neutral.bg-tint-hover"),
				]}
			>
				<img
					src={photo.src}
					alt={photo.alt}
					width={photo.width}
					height={photo.height}
					loading="lazy"
					mix={[
						width("100%"),
						aspect("video"),
						rounded("md"),
						bg("neutral.bg-tint"),
						raw({ objectFit: "contain", display: "block" }),
					]}
				/>
				<figcaption
					mix={[hstack({ gap: 3, align: "center", justify: "between" }), flexWrap("wrap")]}
				>
					<span mix={[grid()]}>
						<span mix={[weight("medium")]}>{photo.label}</span>
						<span mix={[text("sm"), fg("neutral.muted")]}>
							{photo.width} × {photo.height} · {photo.format}
						</span>
					</span>
					<LinkButton href={photo.src} download={filename} size="sm" variant="outline">
						{download}
					</LinkButton>
				</figcaption>
			</figure>
		);
	};
}

/** The photos cleared for publishing, each with its size and its download. */
export function Photos(
	handle: Handle<{ photos: ReadonlyArray<PressKit.Photo>; labels: PressKit.Labels }>,
) {
	return () => {
		let { labels, photos } = handle.props;
		return (
			<Section id="photos" title={labels.photos} note={labels.photosNote}>
				<div mix={[grid(), gap(4), gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") })]}>
					{photos.map((photo) => (
						<PhotoCard key={photo.src} photo={photo} download={labels.download} />
					))}
				</div>
			</Section>
		);
	};
}
