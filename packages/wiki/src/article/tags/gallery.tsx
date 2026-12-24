/**
 * Captioned images in a grid, each opening larger in a viewer the browser shows without script; the
 * viewer's own script adds the arrow keys and opening at the image that was pressed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text } from "@sdxc/u/typography";
import { Lightbox } from "@sdxc/ui/lightbox";

import type { InfoboxImage } from "../../types.js";

import { ArticleScope } from "../scope.js";

/** Types of {@link Gallery}. */
export namespace Gallery {
	/** The images written inside the tag, whose titles are their captions. */
	export interface Props {
		images?: InfoboxImage[];
		children?: RemixNode;
	}
}

/** Draws the grid and its viewer; nothing for a gallery with no image it may show. */
export function Gallery(handle: Handle<Gallery.Props>) {
	return () => {
		let { images = [] } = handle.props;
		if (images.length === 0) return null;

		let scope = handle.context.get(ArticleScope);
		let label = scope.translate("infobox.images");
		let viewer = `${handle.id}-gallery`;

		return (
			<div data-wiki-gallery>
				<ul
					mix={[
						grid(),
						gap(3),
						m(0),
						when("&&", p(0)),
						raw({ gridTemplateColumns: "repeat(auto-fill, minmax(min(10rem, 100%), 1fr))" }),
						when("&&", raw({ listStyleType: "none" })),
					]}
				>
					{images.map((image, index) => (
						<li key={index} data-slot="wiki-gallery-image">
							<figure mix={[m(0), grid(), gap(1)]}>
								<Lightbox.Trigger
									lightbox={viewer}
									index={index}
									aria-label={image.alt || image.caption ? undefined : `${label} ${index + 1}`}
								>
									<img
										src={image.src}
										alt={image.alt || image.caption || ""}
										loading="lazy"
										mix={[
											rounded("md"),
											raw({ inlineSize: "100%", aspectRatio: "4 / 3", objectFit: "contain" }),
										]}
									/>
								</Lightbox.Trigger>
								{image.caption && (
									<figcaption mix={[text("sm"), fg("neutral")]}>{image.caption}</figcaption>
								)}
							</figure>
						</li>
					))}
				</ul>
				<Lightbox
					id={viewer}
					label={label}
					items={images}
					labels={{
						close: scope.translate("gallery.close"),
						previous: scope.translate("gallery.previous"),
						next: scope.translate("gallery.next"),
					}}
				>
					{(image, index) => (
						<Lightbox.Slide key={index}>
							<Lightbox.Image src={image.src} alt={image.alt || image.caption || ""} />
							{image.caption && <Lightbox.Caption>{image.caption}</Lightbox.Caption>}
						</Lightbox.Slide>
					)}
				</Lightbox>
			</div>
		);
	};
}
