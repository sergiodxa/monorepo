/**
 * The list of JSON Schemas the packages publish, each with the package it comes from and every
 * address it answers at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { listStyle, raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { font, overflowWrap, text, weight } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";

import type { PublishedSchema } from "~/resources/content/schemas";

import { pkgHref } from "~/app/services/package-sites";
import { absoluteUrl } from "~/config/constants";

namespace SchemasView {
	export interface Props {
		description: string;
		schemas: PublishedSchema[];
	}
}

/** A schema's link loads as a document, since the browser reads JSON itself. */
export default function SchemasView(handle: Handle<SchemasView.Props>) {
	return () => {
		let { description, schemas } = handle.props;

		return (
			<article>
				<DocsPageHeader>
					<DocsPageHeader.Title>JSON Schemas</DocsPageHeader.Title>
					<DocsPageHeader.Description>{description}</DocsPageHeader.Description>
				</DocsPageHeader>

				<ul mix={[m("2rem", 0, 0, 0), p(0), listStyle("none")]}>
					{schemas.map((schema) => (
						<li
							key={schema.name}
							mix={[
								vstack({ gap: 2, align: "stretch" }),
								p("1.5rem", 0),
								raw({ borderBlockStart: "1px solid var(--ui-neutral-border)" }),
							]}
						>
							<h2 mix={[m(0), text("lg"), weight("medium"), fg("neutral.emphasis")]}>
								{schema.name}
							</h2>
							<p mix={[m(0), fg("neutral")]}>{schema.description}</p>
							<p mix={[m(0), text("sm"), fg("neutral")]}>
								From <Link href={pkgHref.site(schema.package)}>@sdxc/{schema.package}</Link>
							</p>
							{schema.hrefs.map((href) => (
								<p key={href} mix={[m(0), text("sm"), font("mono"), overflowWrap("anywhere")]}>
									<Link href={href} data-rmx-document>
										{absoluteUrl(href)}
									</Link>
								</p>
							))}
						</li>
					))}
				</ul>
			</article>
		);
	};
}
