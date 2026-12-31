/**
 * The about page's last section: where else to find the author, by name and address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flexWrap, hstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";

import type { AboutPage } from "~/app/services/about-page";

import { Section } from "~/resources/views/about/section";

/** A link's URL as a reader would type it: no scheme, no `www.`, no trailing slash. */
function displayUrl(href: string): string {
	let url = new URL(href);
	return `${url.host.replace(/^www\./, "")}${url.pathname.replace(/\/$/, "")}`;
}

/** Where else to find the author. */
export function Links(handle: Handle<{ title: string; links: ReadonlyArray<AboutPage.Link> }>) {
	return () => {
		let { links, title } = handle.props;
		return (
			<Section id="links" title={title}>
				<ul mix={[m(0), p(0), hstack({ gap: 5 }), flexWrap("wrap"), raw({ listStyle: "none" })]}>
					{links.map((link) => (
						<li key={link.href}>
							<Link href={link.href} mix={[weight("medium")]}>
								{link.label}
							</Link>{" "}
							<span mix={[text("sm"), fg("neutral.muted")]}>{displayUrl(link.href)}</span>
						</li>
					))}
				</ul>
			</Section>
		);
	};
}
