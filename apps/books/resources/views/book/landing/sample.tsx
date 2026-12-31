/**
 * The free chapter's band: what an email unlocks and the form that sends it, beside the chapter's
 * first page as the book prints it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { FeatureBand, LandingHeader } from "@sdxc/ui/landing";

import type { BookCopy } from "~/resources/content/books";

import SamplePage from "~/resources/views/book/sample-page";
import EmailForm from "~/resources/views/site/email-form";

namespace Sample {
	export interface Props {
		copy: BookCopy["sample"];
		/** Where the form posts. */
		action: string;
	}
}

/**
 * Renders the band the landing's `#sample` links land on.
 *
 * @param handle Runtime handle carrying the offer and the form's endpoint.
 * @returns The render function producing the band.
 */
export default function Sample(handle: Handle<Sample.Props>) {
	return () => {
		let { action, copy } = handle.props;
		return (
			<FeatureBand id="sample" layout="split" ruled>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>Free chapter</LandingHeader.Eyebrow>
						<LandingHeader.Title>{copy.title}</LandingHeader.Title>
						{copy.description ? (
							<LandingHeader.Description>{copy.description}</LandingHeader.Description>
						) : null}
					</LandingHeader>
					<EmailForm
						action={action}
						submitLabel="Read the chapter"
						note="No spam. Unsubscribe anytime."
					/>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<SamplePage page={copy.page} />
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
