/**
 * The press kit's addresses: the site and the accounts a program can print.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { overflowWrap, text, tracking, weight } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";

import type { PressKit } from "~/app/services/press-kit";

import { Section } from "~/resources/views/press/section";

/** A profile URL as a reader would type it: no scheme, no `www.`, no trailing slash. */
function displayUrl(href: string): string {
	let url = new URL(href);
	return `${url.host.replace(/^www\./, "")}${url.pathname.replace(/\/$/, "")}`;
}

/** Where else to find the author, by address. */
export function Links(handle: Handle<{ title: string; links: ReadonlyArray<PressKit.Link> }>) {
	return () => {
		let { links, title } = handle.props;
		return (
			<Section id="links" title={title}>
				<ul
					mix={[
						m(0),
						p(0),
						grid(),
						gap(3),
						gridTemplate({ columns: repeat("auto-fill", "minmax(min(100%, 13rem), 1fr)") }),
						raw({ listStyle: "none" }),
					]}
				>
					{links.map((link) => (
						<li
							key={link.href}
							mix={[
								vstack({ gap: 1 }),
								p(4),
								rounded("lg"),
								border({ width: 1, color: "neutral" }),
								bg("neutral.bg-tint-hover"),
							]}
						>
							<span
								mix={[
									text("xs"),
									weight("semibold"),
									tracking("wide"),
									fg("neutral.muted"),
									raw({ textTransform: "uppercase" }),
								]}
							>
								{link.label}
							</span>
							<Link href={link.href} mix={[weight("medium"), overflowWrap("anywhere")]}>
								{displayUrl(link.href)}
							</Link>
						</li>
					))}
				</ul>
			</Section>
		);
	};
}
