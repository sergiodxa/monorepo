/**
 * A screenshot inside a case study's text, which opens its full size and carries its caption.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { border, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { leading, text } from "@sdxc/u/typography";

import { versionedShotSrc, shotSize } from "~/app/services/case-studies";
import { ShowcaseScreenshot } from "~/resources/components/showcase-gallery";

namespace CaseStudyFigure {
	export interface Props {
		src: string;
		/** The Markdown image's title, which reads as the figure's caption. */
		title?: string;
		/** The image's alternative text, as the Markdown wrote it between the brackets. */
		children?: RemixNode;
	}
}

/**
 * A screenshot the Markdown places between paragraphs, drawn as a figure with its caption. It
 * runs wider than the text on a wide screen, so a highlighted feature reads at a glance.
 */
export default function CaseStudyFigure(handle: Handle<CaseStudyFigure.Props>) {
	return () => {
		let { children, src, title } = handle.props;
		let alt = plainText(children);
		let size = shotSize(src);
		return (
			<figure
				mix={[vstack({ gap: 3, align: "stretch" }), raw({ margin: "2.5rem 0", display: "flex" })]}
			>
				<a href={versionedShotSrc(src)} mix={[raw({ display: "block" })]}>
					<ShowcaseScreenshot
						src={src}
						alt={alt}
						width={size?.width}
						height={size?.height}
						loading="lazy"
						mix={[
							border({ width: 1, color: "neutral" }),
							raw({
								display: "block",
								inlineSize: "100%",
								blockSize: "auto",
								marginInline: "auto",
								maxBlockSize: "44rem",
								objectFit: "contain",
								borderRadius: "var(--ui-radius-lg, 0.75rem)",
								backgroundColor: "var(--ui-neutral-bg-tint, Canvas)",
							}),
						]}
					/>
				</a>
				{title === undefined || title === "" ? null : (
					<figcaption mix={[text("sm"), fg("neutral"), leading("snug")]}>{title}</figcaption>
				)}
			</figure>
		);
	};
}

/** The text a rendered alternative text holds, for the `alt` attribute. */
function plainText(node: RemixNode): string {
	if (typeof node === "string" || typeof node === "number") return String(node);
	if (Array.isArray(node)) return node.map((part: RemixNode) => plainText(part)).join("");
	return "";
}
