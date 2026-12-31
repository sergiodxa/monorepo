/**
 * A poster's pictures beside their thumbnails, which a phone swipes through instead, and square
 * photos whose zoom button opens the viewer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Lightbox } from "../components/lightbox.js";
import { storyPhoto } from "../test/story-page.js";

import { ProductGallery } from "./product-gallery.js";

/** One drawn view of the poster: alone, in its frame, or a close detail. */
function View(handle: Handle<{ view: (typeof VIEWS)[number] }>) {
	return () => {
		let { view } = handle.props;
		if (view === "detail") {
			return (
				<svg viewBox="0 0 80 100" aria-hidden="true">
					<rect width="80" height="100" fill="oklch(0.78 0.11 55)" />
					<circle cx="40" cy="60" r="40" fill="oklch(0.93 0.08 90)" />
				</svg>
			);
		}
		let framed = view === "framed";
		return (
			<svg viewBox="0 0 80 100" aria-hidden="true">
				{framed ? <rect width="80" height="100" fill="#8a6a48" /> : null}
				<rect
					x={framed ? 8 : 0}
					y={framed ? 8 : 0}
					width={framed ? 64 : 80}
					height={framed ? 84 : 100}
					fill="oklch(0.78 0.11 55)"
				/>
				<circle cx="40" cy="44" r="14" fill="oklch(0.93 0.08 90)" />
				<path
					d={framed ? "M8 74 Q30 56 50 70 T72 64 V92 H8 Z" : "M0 74 Q30 54 52 70 T80 62 V100 H0 Z"}
					fill="rgb(0 0 0 / 0.28)"
				/>
			</svg>
		);
	};
}

/** The poster's views. */
const VIEWS = ["front", "framed", "detail"] as const;

/** The square photos of a print on a wall. */
const PHOTOS = [
	{ src: storyPhoto(200, 1000, 1000), alt: "Tidepool above a sofa" },
	{ src: storyPhoto(130, 1000, 1000), alt: "Tidepool in a hallway" },
	{ src: storyPhoto(25, 1000, 1000), alt: "Tidepool beside a window" },
];

export default {
	poster: () => (
		<div mix={css({ maxInlineSize: "26rem" })}>
			<ProductGallery background="oklch(0.95 0.01 80)">
				<ProductGallery.Thumbnails>
					{VIEWS.map((view, index) => (
						<ProductGallery.Thumbnail
							key={view}
							href={`/prints/dune-at-dusk?image=${view}`}
							current={index === 0}
							aria-label={`Dune at dusk, ${view}`}
						>
							<View view={view} />
						</ProductGallery.Thumbnail>
					))}
				</ProductGallery.Thumbnails>
				<ProductGallery.Stage aria-label="Dune at dusk, front">
					<View view="front" />
				</ProductGallery.Stage>
				<ProductGallery.Strip>
					{VIEWS.map((view, index) => (
						<ProductGallery.Slide
							key={view}
							index={index}
							current={index === 0}
							aria-label={`Dune at dusk, ${view}, image ${index + 1} of ${VIEWS.length}`}
						>
							<View view={view} />
						</ProductGallery.Slide>
					))}
				</ProductGallery.Strip>
				<ProductGallery.Dots>
					{VIEWS.map((view, index) => (
						<ProductGallery.Dot
							key={view}
							index={index}
							current={index === 0}
							title={`Dune at dusk, ${view}`}
						/>
					))}
				</ProductGallery.Dots>
			</ProductGallery>
		</div>
	),
	squareWithZoom: () => (
		<div mix={css({ maxInlineSize: "26rem" })}>
			<ProductGallery ratio="1 / 1">
				<ProductGallery.Thumbnails>
					{PHOTOS.map((photo, index) => (
						<ProductGallery.Thumbnail
							key={photo.alt}
							href={`/prints/tidepool?image=${index + 1}`}
							current={index === 1}
							aria-label={photo.alt}
						>
							<img src={photo.src} alt="" />
						</ProductGallery.Thumbnail>
					))}
				</ProductGallery.Thumbnails>
				<ProductGallery.Stage aria-label={PHOTOS[1]?.alt}>
					<img src={PHOTOS[1]?.src} alt="" />
				</ProductGallery.Stage>
				<ProductGallery.Zoom lightbox="tidepool-photos" index={1} aria-label="Zoom" />
				<ProductGallery.Strip>
					{PHOTOS.map((photo, index) => (
						<ProductGallery.Slide
							key={photo.alt}
							index={index}
							current={index === 1}
							aria-label={photo.alt}
						>
							<img src={photo.src} alt="" />
						</ProductGallery.Slide>
					))}
				</ProductGallery.Strip>
				<ProductGallery.Dots>
					{PHOTOS.map((photo, index) => (
						<ProductGallery.Dot
							key={photo.alt}
							index={index}
							current={index === 1}
							title={photo.alt}
						/>
					))}
				</ProductGallery.Dots>
			</ProductGallery>
			<Lightbox id="tidepool-photos" label="Photos of Tidepool" items={PHOTOS}>
				{(photo) => (
					<Lightbox.Slide key={photo.alt}>
						<Lightbox.Image src={photo.src} alt={photo.alt} />
						<Lightbox.Caption>{photo.alt}</Lightbox.Caption>
					</Lightbox.Slide>
				)}
			</Lightbox>
		</div>
	),
} satisfies Stories;
