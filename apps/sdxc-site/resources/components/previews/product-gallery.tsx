/**
 * Live preview for `ProductGallery`: a poster's three pictures on a stage that zooms under
 * the pointer, with a rail of thumbnail links, and a swipeable strip on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { ProductGallery } from "@sdxc/ui/commerce/product-gallery";

/** The source the page shows. */
const CODE = `<ProductGallery>
	<ProductGallery.Thumbnails>
		{images.map((image, index) => (
			<ProductGallery.Thumbnail href={\`?image=\${image.id}\`} current={index === shown} aria-label={image.alt}>
				<img src={image.src} alt="" />
			</ProductGallery.Thumbnail>
		))}
	</ProductGallery.Thumbnails>
	<ProductGallery.Stage aria-label={images[shown].alt}><img src={images[shown].src} alt="" /></ProductGallery.Stage>
	<ProductGallery.Zoom lightbox="poster-photos" index={shown} aria-label="Zoom" />
	<ProductGallery.Strip>
		{images.map((image, index) => (
			<ProductGallery.Slide index={index} current={index === shown} aria-label={\`\${image.alt}, image \${index + 1} of \${images.length}\`}>
				<img src={image.src} alt="" />
			</ProductGallery.Slide>
		))}
	</ProductGallery.Strip>
	<ProductGallery.Dots>
		{images.map((image, index) => <ProductGallery.Dot index={index} current={index === shown} title={image.alt} />)}
	</ProductGallery.Dots>
</ProductGallery>
<Lightbox id="poster-photos" label="Photos of Dune at dusk" items={images}>
	{(image) => (
		<Lightbox.Slide key={image.src}>
			<Lightbox.Image src={image.src} alt={image.alt} />
		</Lightbox.Slide>
	)}
</Lightbox>`;

/** One drawn view of the poster: alone, in its frame, or a close detail. */
function View(handle: Handle<{ view: "front" | "framed" | "detail" }>) {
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
				<path d="M8 74 Q30 56 50 70 T72 64 V92 H8 Z" fill="rgb(0 0 0 / 0.28)" />
			</svg>
		);
	};
}

/** The poster's views. */
const VIEWS = ["front", "framed", "detail"] as const;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "24rem", paddingBlock: "1rem" })]}>
			<ProductGallery background="oklch(0.95 0.01 80)">
				<ProductGallery.Thumbnails>
					{VIEWS.map((view, index) => (
						<ProductGallery.Thumbnail
							href={`/examples/shop/dune?image=${view}`}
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
							index={index}
							current={index === 0}
							aria-label={`Dune at dusk, ${view}, Image ${index + 1} of ${VIEWS.length}`}
						>
							<View view={view} />
						</ProductGallery.Slide>
					))}
				</ProductGallery.Strip>
				<ProductGallery.Dots>
					{VIEWS.map((view, index) => (
						<ProductGallery.Dot
							index={index}
							current={index === 0}
							title={`Dune at dusk, ${view}`}
						/>
					))}
				</ProductGallery.Dots>
			</ProductGallery>
		</div>
	),
};
