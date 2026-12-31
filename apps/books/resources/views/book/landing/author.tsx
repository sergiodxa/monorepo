/**
 * Who wrote the book: the portrait beside the bio, the credentials that back it and the author's
 * links.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { m, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { AuthorBand, LandingHeader } from "@sdxc/ui/landing";

import type { BookCopy } from "~/resources/content/books";

namespace Author {
	export interface Props {
		author: BookCopy.Author;
	}
}

/**
 * Renders the band, with the portrait in its own colours, set whole at the foot of its plate
 * so a square picture fills the band's 3:4 frame uncropped.
 *
 * @param handle Runtime handle carrying the author.
 * @returns The render function producing the band.
 */
export default function Author(handle: Handle<Author.Props>) {
	return () => {
		let { author } = handle.props;
		return (
			<AuthorBand id="author" ruled>
				<AuthorBand.Portrait>
					<img
						src={author.photo}
						alt={`Portrait of ${author.name}`}
						mix={[
							raw({
								display: "block",
								inlineSize: "100%",
								blockSize: "100%",
								objectFit: "contain",
								objectPosition: "50% 100%",
								paddingBlockStart: "12%",
								backgroundColor: "var(--ui-neutral-bg-tint-hover)",
							}),
						]}
					/>
				</AuthorBand.Portrait>
				<AuthorBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>About the author</LandingHeader.Eyebrow>
						<LandingHeader.Title>{author.title}</LandingHeader.Title>
						<LandingHeader.Description>{author.bio}</LandingHeader.Description>
					</LandingHeader>
					<ul
						mix={[
							m(0),
							p(0),
							raw({
								listStyle: "none",
								borderBlockStart: "1px solid var(--ui-landing-hairline)",
							}),
							when(
								"& > li",
								raw({
									paddingBlock: "0.75rem",
									borderBlockEnd: "1px solid var(--ui-landing-hairline)",
								}),
							),
							fg("neutral"),
						]}
					>
						{author.credentials.map((line) => (
							<li>{line}</li>
						))}
					</ul>
					<AuthorBand.Byline>
						<AuthorBand.Name>{author.name}</AuthorBand.Name>
						<AuthorBand.JobTitle>{author.jobTitle}</AuthorBand.JobTitle>
						<AuthorBand.Social>
							{author.links.map((link) => (
								<AuthorBand.SocialLink href={link.href} aria-label={link.label} title={link.label}>
									{link.icon}
								</AuthorBand.SocialLink>
							))}
						</AuthorBand.Social>
					</AuthorBand.Byline>
				</AuthorBand.Copy>
			</AuthorBand>
		);
	};
}
