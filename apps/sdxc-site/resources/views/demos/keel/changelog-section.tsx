/**
 * Keel's latest releases. The newest one is the release the hero's pin links to, so its date and
 * its anchor stay in step with that link.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ArrowRightIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { font, text } from "@sdxc/u/typography";
import { HeadingScope } from "@sdxc/ui";
import { ChangelogStrip, Rails } from "@sdxc/ui/landing";

/** The releases the changelog lists, newest first. */
const RELEASES = [
	{
		dateTime: "2026-10-28",
		date: "Oct 28, 2026",
		title: "Spend alerts on every plan",
		body: "Warn customers at 80% of their commitment and again at 100%.",
	},
	{
		dateTime: "2026-10-14",
		date: "Oct 14, 2026",
		title: "Replay a month in the sandbox",
		body: "Diff every invoice a draft plan would change before you ship it.",
	},
	{
		dateTime: "2026-09-30",
		date: "Sep 30, 2026",
		title: "Unique-count meters",
		body: "Bill per active seat, device or project, counted once a period.",
	},
	{
		dateTime: "2026-09-16",
		date: "Sep 16, 2026",
		title: "Credit notes over the API",
		body: "Issue and void credit notes, each tied to the line it corrects.",
	},
] as const;

/**
 * The changelog: the four latest releases on one dated rule, closing the ruled column,
 * since a billing product's pace of releases is part of what a buyer weighs.
 *
 * @returns The render function producing the strip.
 */
export function ChangelogSection() {
	return () => (
		<Rails id="changelog" ruled marks="corners">
			<HeadingScope level={2}>
				<ChangelogStrip>
					<ChangelogStrip.Header>
						<ChangelogStrip.Title>Changelog</ChangelogStrip.Title>
						<a
							href="#changelog"
							mix={[hstack({ gap: 1.5, align: "center" }), font("mono"), text("sm")]}
						>
							All releases
							<ArrowRightIcon
								aria-hidden="true"
								mix={[raw({ inlineSize: "1em", blockSize: "1em" })]}
							/>
						</a>
					</ChangelogStrip.Header>
					<ChangelogStrip.List>
						{RELEASES.map((release) => (
							<ChangelogStrip.Entry key={release.dateTime}>
								<ChangelogStrip.Body>
									<ChangelogStrip.Date dateTime={release.dateTime}>
										{release.date}
									</ChangelogStrip.Date>
									<ChangelogStrip.EntryTitle>{release.title}</ChangelogStrip.EntryTitle>
									<ChangelogStrip.Summary>{release.body}</ChangelogStrip.Summary>
								</ChangelogStrip.Body>
							</ChangelogStrip.Entry>
						))}
					</ChangelogStrip.List>
				</ChangelogStrip>
			</HeadingScope>
		</Rails>
	);
}
