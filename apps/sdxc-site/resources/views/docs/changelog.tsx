/**
 * Every dated release, newest first, with its notes and where it was published. When the releases
 * cannot be read, it says where else they are.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";
import type { Handle } from "remix/component";

import { formatDate } from "@sdxc/dates";
import { toRemix } from "@sdxc/markdown/remix";
import { MicroTime, mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, m } from "@sdxc/u/size";
import { font, text, tracking, weight } from "@sdxc/u/typography";
import { Callout, Separator, Typeset } from "@sdxc/ui";
import { Skeleton } from "@sdxc/ui/app/skeleton";
import { DocsPageHeader } from "@sdxc/ui/docs";

import type { Release } from "~/app/services/changelog";

import { DOCS_COMPONENTS } from "~/resources/components/markdown-components";
import routes from "~/routes/web";

const TITLE = "Changelog";

/** Release dates are stated in the zone the version scheme names its day in. */
const TIME_ZONE = "UTC";

/** Where the releases are read, which is where a reader goes when this page has none. */
const RELEASES_HREF = "https://github.com/sergiodxa/monorepo/releases";

/** A release with its notes parsed, `null` when it went out with none that can be read. */
export interface ReleaseEntry {
	release: Release;
	notes: Markdown.Document | null;
}

/** Release blocks the stored page reserves under the header, before the notes arrive. */
const PLACEHOLDER_RELEASES = 2;

namespace ChangelogHeader {
	export interface Props {
		description: string;
	}
}

/**
 * The crumbs, title and description every changelog page opens with. The stored page and
 * the frame share them, so the heading is already in place when the notes arrive.
 */
function ChangelogHeader(handle: Handle<ChangelogHeader.Props>) {
	return () => (
		<header mix={[vstack({ gap: 3 })]}>
			<DocsPageHeader>
				<DocsPageHeader.Crumbs>
					<DocsPageHeader.Crumb href={routes.docs.index.href()}>Documentation</DocsPageHeader.Crumb>
					<DocsPageHeader.Crumb>Releases</DocsPageHeader.Crumb>
					<DocsPageHeader.Crumb current>{TITLE}</DocsPageHeader.Crumb>
				</DocsPageHeader.Crumbs>
				<DocsPageHeader.Title>
					<span mix={[mf("p-name")]}>{TITLE}</span>
				</DocsPageHeader.Title>
				<DocsPageHeader.Description>{handle.props.description}</DocsPageHeader.Description>
			</DocsPageHeader>
		</header>
	);
}

namespace ChangelogView {
	export interface Props {
		description: string;
		releases: ReleaseEntry[];
	}
}

/** The releases, or the note that stands in for them. */
export default function ChangelogView(handle: Handle<ChangelogView.Props>) {
	return () => {
		let { description, releases } = handle.props;

		return (
			<article mix={[mf("h-feed")]}>
				<ChangelogHeader description={description} />

				{releases.length === 0 ? (
					<div mix={[m("2.5rem", 0, 0, 0)]}>
						<Callout kind="note">
							<Callout.Title>Note</Callout.Title>
							<p mix={[m(0)]}>
								The releases could not be read just now. Every one of them is published in full{" "}
								<a href={RELEASES_HREF} mix={[fg("brand")]} rel="noreferrer">
									on GitHub
								</a>
								, and this page fills in again as soon as the call answers.
							</p>
						</Callout>
					</div>
				) : (
					<div mix={[vstack({ gap: 10 }), m("2.5rem", 0, 0, 0)]}>
						{releases.map(({ notes, release }, index) => {
							let publishedAt = new Date(release.publishedAt);

							return (
								<section key={release.version} mix={[mf("h-entry"), vstack({ gap: 4 })]}>
									{index > 0 ? <Separator /> : null}

									<div mix={[vstack({ gap: 1 })]}>
										<h2
											id={release.version}
											mix={[
												mf("p-name"),
												m(0),
												font("mono"),
												text("2xl"),
												weight("bold"),
												tracking("tight"),
											]}
										>
											{release.version}
										</h2>

										<div mix={[hstack({ gap: 3, align: "center" }), text("sm")]}>
											<span mix={[fg("neutral.muted")]}>
												<MicroTime property="dt-published" value={publishedAt}>
													{formatDate(publishedAt, {
														locale: "en-US",
														timeZone: TIME_ZONE,
														dateStyle: "long",
													})}
												</MicroTime>
											</span>
											<a
												href={release.href}
												mix={[mf("u-url", "u-uid"), fg("brand")]}
												rel="noreferrer"
											>
												On GitHub
											</a>
										</div>
									</div>

									<div mix={[mf("e-content")]}>
										{notes ? (
											<Typeset preset="docs">
												{toRemix(notes, { components: DOCS_COMPONENTS })}
											</Typeset>
										) : (
											<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
												This release went out with no notes.
											</p>
										)}
									</div>
								</section>
							);
						})}
					</div>
				)}
			</article>
		);
	};
}

namespace ChangelogFallback {
	export interface Props {
		description: string;
	}
}

/**
 * The changelog a stored page shows before the frame lists a release. It keeps the header
 * and the shape of a release, and leaves the versions, dates and notes out.
 */
export function ChangelogFallback(handle: Handle<ChangelogFallback.Props>) {
	return () => (
		<article mix={[mf("h-feed")]}>
			<ChangelogHeader description={handle.props.description} />

			<div aria-hidden="true" mix={[vstack({ gap: 10 }), m("2.5rem", 0, 0, 0)]}>
				{Array.from({ length: PLACEHOLDER_RELEASES }, (_, index) => (
					<section key={index} mix={[vstack({ gap: 4 })]}>
						{index > 0 ? <Separator /> : null}

						<div mix={[vstack({ gap: 1 })]}>
							<Skeleton mix={[is("8rem"), raw({ blockSize: "1.75rem" })]} />
							<Skeleton mix={[is("14rem"), raw({ blockSize: "0.875rem" })]} />
						</div>

						<div mix={[vstack({ gap: 2 })]}>
							<Skeleton mix={[is("100%")]} />
							<Skeleton mix={[is("92%")]} />
							<Skeleton mix={[is("76%")]} />
						</div>
					</section>
				))}
			</div>
		</article>
	);
}
