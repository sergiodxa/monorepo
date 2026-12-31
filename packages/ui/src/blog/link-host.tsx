/**
 * The site an outbound link goes to, shown as its host with an arrow out, so a reader knows
 * where a bookmark leads before following it. The host and arrow stay on one line wherever the
 * link sits: beside a title, in a meta row, or on a line of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { ArrowUpRightIcon } from "@sdxc/icons";
import { border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { inlineFlex, items, shrink } from "@sdxc/u/layout";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { font, nowrap, text, textDecoration } from "@sdxc/u/typography";

import { innerGap } from "./styles/inner-gap.js";

/**
 * Prop types for {@link LinkHost}.
 */
export namespace LinkHost {
	/**
	 * `plain` sets the host as small muted text; `chip` draws it in a hairline pill in the
	 * monospace face, to stand beside a title.
	 */
	export type Variant = "plain" | "chip";

	/** Every native `<a>` attribute, with `href` required. */
	export type Props = TagProps<"a"> & {
		/** The outbound address; its host is the link's text. */
		href: string;
		/** @default "plain" */
		variant?: Variant;
		/** Text shown in place of the host, such as "Visit example.com". */
		children?: RemixNode;
	};
}

/**
 * The host a URL points at, without a leading `www.`; an address that does not parse comes
 * back as given, so a relative or malformed `href` still shows something readable.
 *
 * @example linkHost("https://www.example.com/post") // "example.com"
 */
export function linkHost(href: string): string {
	let url = URL.parse(href);
	if (url === null || url.hostname === "") return href;
	return url.hostname.replace(/^www\./, "");
}

/**
 * Renders an `<a>` to the outbound address reading its host and an arrow out, opened with
 * `rel="noreferrer"` unless the caller sets its own `rel`. The arrow is decorative, so the
 * link's accessible name is the host, or the `children` that replace it.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the link.
 * @example <LinkHost href="https://www.example.com/essay" />
 * @example <LinkHost href={post.url} variant="chip" />
 * @example <LinkHost href={post.url}>Visit {linkHost(post.url)}</LinkHost>
 */
export function LinkHost(handle: Handle<LinkHost.Props>) {
	return () => {
		let { children, href, mix, rel, variant = "plain", ...rest } = handle.props;
		return (
			<a
				rel={rel ?? "noreferrer"}
				data-slot="link-host"
				{...rest}
				href={href}
				data-variant={variant}
				mix={mergeMix(
					[
						inlineFlex(),
						items("center"),
						innerGap("0.25em"),
						raw({ verticalAlign: "baseline" }),
						nowrap(),
						text("sm"),
						fg("neutral.muted"),
						textDecoration("none"),
						rounded("sm"),
						hover(fg("brand")),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
						when("&[data-variant='chip']", [
							font("mono"),
							text("xs"),
							border({ width: 1, color: "neutral" }),
							raw({
								paddingInline: "0.45em",
								paddingBlock: "0.1em",
								borderRadius: "999px",
								fontWeight: 400,
							}),
						]),
						when("&[data-variant='chip']:hover", border("brand.strong")),
						when("& > svg", [shrink(0), raw({ inlineSize: "1em", blockSize: "1em" })]),
					],
					mix,
				)}
			>
				{children ?? linkHost(href)}
				<ArrowUpRightIcon aria-hidden="true" />
			</a>
		);
	};
}
