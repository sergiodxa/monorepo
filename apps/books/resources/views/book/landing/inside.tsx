/**
 * What the book holds, as claims beside the chapter's own code in tabs, so a reader judges the
 * writing and the code before paying.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { weight } from "@sdxc/u/typography";
import { CodeStage, FeatureBand, LandingHeader } from "@sdxc/ui/landing";

import type { BookCopy } from "~/resources/content/books";

namespace Inside {
	export interface Props {
		copy: BookCopy["inside"];
		/** How many pages the book has, which the title counts. */
		pages: number;
	}
}

/**
 * Renders the band, opening on the first code sample.
 *
 * @param handle Runtime handle carrying the claims, the code and the page count.
 * @returns The render function producing the band.
 */
export default function Inside(handle: Handle<Inside.Props>) {
	return () => {
		let { copy, pages } = handle.props;
		return (
			<FeatureBand id="inside" layout="split" lean="media" ruled>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>What’s inside</LandingHeader.Eyebrow>
						<LandingHeader.Title>{copy.title(pages)}</LandingHeader.Title>
						{copy.description ? (
							<LandingHeader.Description>{copy.description}</LandingHeader.Description>
						) : null}
					</LandingHeader>
					<dl mix={[m(0), vstack({ gap: 4, align: "stretch" })]}>
						{copy.claims.map((claim) => (
							<div mix={[vstack({ gap: 1, align: "stretch" })]}>
								<dt mix={[weight("semibold"), fg("neutral.emphasis")]}>{claim.title}</dt>
								<dd mix={[m(0), fg("neutral")]}>{claim.body}</dd>
							</div>
						))}
					</dl>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<CodeStage variant="code" name="book-inside-code">
						<CodeStage.Header>
							<CodeStage.Tabs>
								{copy.samples.map((sample, index) => (
									<CodeStage.Tab value={String(index)} defaultChecked={index === 0}>
										{sample.label}
									</CodeStage.Tab>
								))}
							</CodeStage.Tabs>
						</CodeStage.Header>
						<CodeStage.Panels>
							{copy.samples.map((sample, index) => (
								<CodeStage.Panel value={String(index)} language={sample.language}>
									{sample.code}
								</CodeStage.Panel>
							))}
						</CodeStage.Panels>
					</CodeStage>
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
