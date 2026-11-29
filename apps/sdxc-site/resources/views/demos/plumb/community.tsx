/**
 * The community band: the repository's four counts as display figures, then a mosaic of
 * the people who committed to Plumb ending on everyone else, so the stars come with the
 * names behind them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { vstack } from "@sdxc/u/layout";
import { ContributorWall, LandingHeader, LandingSection, StatStrip } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";
import { CONTRIBUTORS, REPO } from "~/resources/views/demos/plumb/data";

/**
 * Renders the band. The figures sit over the wall at the same measure, and the closing
 * tile counts the contributors the wall leaves out.
 *
 * @returns The render function producing the band.
 */
export function CommunityChapter() {
	return () => (
		<LandingSection id="community" ruled mix={[renderNearView(566, 701)]}>
			<LandingHeader>
				<LandingHeader.Eyebrow>CONTRIBUTORS.md</LandingHeader.Eyebrow>
				<LandingHeader.Title>{`${REPO.contributors} people have shipped plumb`}</LandingHeader.Title>
				<LandingHeader.Description>
					Two maintainers review every pull request;{" "}
					<strong>most of the code came from everyone else</strong>, from typo fixes to the
					compiler's array fast path.
				</LandingHeader.Description>
			</LandingHeader>
			<div mix={[vstack({ gap: 12, align: "stretch" })]}>
				<StatStrip size="display" variant="ruled">
					<StatStrip.Item>
						<StatStrip.Figure>{REPO.stars}</StatStrip.Figure>
						<StatStrip.Label>Stars on GitHub</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>{REPO.weeklyDownloads}</StatStrip.Figure>
						<StatStrip.Label>Weekly downloads</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>{REPO.contributors}</StatStrip.Figure>
						<StatStrip.Label>Contributors</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>{REPO.openIssues}</StatStrip.Figure>
						<StatStrip.Label>Open issues</StatStrip.Label>
					</StatStrip.Item>
				</StatStrip>
				<ContributorWall
					aria-label="Contributors to plumb, most commits first"
					columns={[9, 12, 18]}
				>
					{CONTRIBUTORS.map((name) => (
						<ContributorWall.Person key={name} href="#community" name={name} />
					))}
					<ContributorWall.More
						href="#community"
						aria-label={`All ${REPO.contributors} contributors`}
					>
						{`+${REPO.contributors - CONTRIBUTORS.length}`}
					</ContributorWall.More>
				</ContributorWall>
			</div>
		</LandingSection>
	);
}
