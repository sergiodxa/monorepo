/**
 * A stay's photos as a grid that opens the viewer at the one pressed, the viewer already open, and
 * a gallery of a single photo.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { storyPhoto } from "../test/story-page.js";

import { Lightbox } from "./lightbox.js";

/** The stay's photos, in the order the viewer pages through them. */
const PHOTOS = [
	{
		src: storyPhoto(250, 1200, 800),
		alt: "A cedar cabin under pines at dusk",
		caption: "Fern Cabin at dusk",
	},
	{
		src: storyPhoto(25, 1200, 800),
		alt: "A wood stove beside a reading chair",
		caption: "Living room",
	},
	{
		src: storyPhoto(45, 800, 1200),
		alt: "A loft bed under a round window",
		caption: "Sleeping loft",
	},
	{
		src: storyPhoto(200, 1600, 700),
		alt: "A wooden dock reaching into a still lake",
		caption: "Private dock",
	},
	{
		src: storyPhoto(130, 1200, 800),
		alt: "A trail between ferns into the woods",
		caption: "Trail to the falls",
	},
];

/** The viewer over the first `count` photos, open from the start when `initial` names one. */
function CabinViewer(handle: Handle<{ count?: number; initial?: number }>) {
	return () => (
		<Lightbox
			id="fern-cabin"
			label="Photos of Fern Cabin"
			items={PHOTOS.slice(0, handle.props.count)}
			initial={handle.props.initial}
		>
			{(photo) => (
				<Lightbox.Slide key={photo.caption}>
					<Lightbox.Image src={photo.src} alt={photo.alt} />
					<Lightbox.Caption>{photo.caption}</Lightbox.Caption>
				</Lightbox.Slide>
			)}
		</Lightbox>
	);
}

export default {
	photoGrid: () => (
		<>
			<div
				mix={css({
					display: "grid",
					gridTemplateColumns: "2fr 1fr 1fr",
					gridTemplateRows: "repeat(2, minmax(0, 1fr))",
					gap: "0.375rem",
					maxInlineSize: "36rem",
					aspectRatio: "2 / 1",
					borderRadius: "0.75rem",
					overflow: "hidden",
				})}
			>
				{PHOTOS.map((photo, index) => (
					<Lightbox.Trigger
						key={photo.caption}
						lightbox="fern-cabin"
						index={index}
						aria-label={`Open photo ${index + 1}: ${photo.caption}`}
						mix={css({
							minBlockSize: 0,
							overflow: "hidden",
							"&:first-child": { gridRow: "span 2" },
							"& > img": {
								display: "block",
								inlineSize: "100%",
								blockSize: "100%",
								objectFit: "cover",
							},
						})}
					>
						<img src={photo.src} alt="" />
					</Lightbox.Trigger>
				))}
			</div>
			<CabinViewer />
		</>
	),
	openAtThird: () => <CabinViewer initial={2} />,
	onePhoto: () => <CabinViewer count={1} initial={0} />,
} satisfies Stories;
