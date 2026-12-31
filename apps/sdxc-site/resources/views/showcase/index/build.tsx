/**
 * The showcase's closing band, which sends a reader to install their first package or browse them
 * all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { pkgHref } from "~/app/services/package-sites";
import Actions from "~/resources/components/actions";
import SectionBlock from "~/resources/components/section-block";

/** The invitation to start, with its two ways in. */
export default function ShowcaseBuild(_handle: Handle) {
	return () => {
		return (
			<SectionBlock id="build" title="Build your own." tone="grid" align="center">
				<p>Every one of these started with one package. Start yours the same way.</p>

				<Actions
					cta-href="/docs/getting-started/install-and-pin"
					cta-label="Install your first package"
					alt-href={pkgHref.index()}
					alt-label="Browse the packages"
				>
					{null}
				</Actions>
			</SectionBlock>
		);
	};
}
