/**
 * Quoin's selected work: a short running head and claim, then three case studies as
 * full-bleed plates, each stating the problem, what the studio built and the figure it moved,
 * so every project is judged by its result rather than its pictures.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { CaseStudy, LandingSection } from "@sdxc/ui/landing";
import { landingLead } from "@sdxc/ui/styles";

import { renderNearView } from "~/resources/views/demos/near-view";
import { chapter, pageGrid, runningHead, span } from "~/resources/views/demos/quoin/grid";
import CeramicsScene from "~/resources/views/demos/quoin/scene-ceramics";
import HarbourScene from "~/resources/views/demos/quoin/scene-harbour";
import LibraryScene from "~/resources/views/demos/quoin/scene-library";

/**
 * Renders the section's opening and the three spreads, the second and third laid out only
 * as they near the viewport.
 *
 * @returns The render function producing the work section.
 */
export default function StudioWork() {
	return () => (
		<>
			<LandingSection id="work" spacing="compact">
				<div mix={[pageGrid()]}>
					<p mix={[runningHead()]}>
						<span>01 — Selected work</span>
						<span>2023–2026</span>
					</p>
					<div mix={[span("4 / -1"), raw({ display: "grid", gap: "1.5rem" })]}>
						<h2 mix={[chapter()]}>Judge us by the number under each picture</h2>
						<p mix={[landingLead(), raw({ margin: "0" })]}>
							Every engagement starts by agreeing what we will measure, and ends by measuring it.
							These three are from the last three years.
						</p>
					</div>
				</div>
			</LandingSection>
			<CaseStudy spacing="compact">
				<CaseStudy.Head>
					<CaseStudy.Index>01 / 03</CaseStudy.Index>
					<CaseStudy.Client>Harbour Line</CaseStudy.Client>
					<CaseStudy.Meta>River ferries · 2025 · 14 weeks</CaseStudy.Meta>
				</CaseStudy.Head>
				<CaseStudy.Plate
					fill="#0d1b2e"
					aria-label="The departures board on pier 3 at 08:14: the 08:22 to Hoboken Veer reads “Tram 4 waits 3 min”, over a map of the river and its four stops."
				>
					<HarbourScene />
				</CaseStudy.Plate>
				<CaseStudy.Title>A ferry that tells you the tram will wait</CaseStudy.Title>
				<CaseStudy.Facts>
					<CaseStudy.Fact>
						<CaseStudy.FactLabel>Problem</CaseStudy.FactLabel>
						<CaseStudy.FactBody>
							Riders changing from ferry to tram missed one connection in five, and the board on the
							pier could not say which.
						</CaseStudy.FactBody>
					</CaseStudy.Fact>
					<CaseStudy.Fact>
						<CaseStudy.FactLabel>What we built</CaseStudy.FactLabel>
						<CaseStudy.FactBody>
							One timetable service behind the pier boards, the rider app and the tram dispatch, so
							a late ferry <strong>holds its tram</strong> and every screen says so.
						</CaseStudy.FactBody>
					</CaseStudy.Fact>
					<CaseStudy.Fact>
						<CaseStudy.FactLabel>Result</CaseStudy.FactLabel>
						<CaseStudy.FactBody>
							<CaseStudy.Figure>−31%</CaseStudy.Figure>
							<span>missed connections over the first winter, against the winter before</span>
						</CaseStudy.FactBody>
					</CaseStudy.Fact>
				</CaseStudy.Facts>
			</CaseStudy>
			<CaseStudy spacing="compact" mix={[renderNearView(1115, 1040)]}>
				<CaseStudy.Head>
					<CaseStudy.Index>02 / 03</CaseStudy.Index>
					<CaseStudy.Client>Mercer Public Library</CaseStudy.Client>
					<CaseStudy.Meta>Seven branches · 2024 · 22 weeks</CaseStudy.Meta>
				</CaseStudy.Head>
				<CaseStudy.Plate
					fill="#cfdccd"
					aria-label="The catalogue answering “books about tidal rivers” with three titles and their shelves, beside the Mercer Sign letterforms and the floor 2 sign they match."
				>
					<LibraryScene />
				</CaseStudy.Plate>
				<CaseStudy.Title>A catalogue that answers in the library’s own words</CaseStudy.Title>
				<CaseStudy.Facts>
					<CaseStudy.Fact>
						<CaseStudy.FactLabel>Problem</CaseStudy.FactLabel>
						<CaseStudy.FactBody>
							A search box that only matched exact titles, and shelf marks that meant nothing to
							anyone standing between the shelves.
						</CaseStudy.FactBody>
					</CaseStudy.Fact>
					<CaseStudy.Fact>
						<CaseStudy.FactLabel>What we built</CaseStudy.FactLabel>
						<CaseStudy.FactBody>
							A plain-language search over the catalogue, and <strong>one typeface</strong> drawn
							for the screens and the signs, so a result reads like the floor it sends you to.
						</CaseStudy.FactBody>
					</CaseStudy.Fact>
					<CaseStudy.Fact>
						<CaseStudy.FactLabel>Result</CaseStudy.FactLabel>
						<CaseStudy.FactBody>
							<CaseStudy.Figure>48s → 19s</CaseStudy.Figure>
							<span>median time from search to the right shelf, timed at three branches</span>
						</CaseStudy.FactBody>
					</CaseStudy.Fact>
				</CaseStudy.Facts>
			</CaseStudy>
			<CaseStudy spacing="compact" mix={[renderNearView(1115, 978)]}>
				<CaseStudy.Head>
					<CaseStudy.Index>03 / 03</CaseStudy.Index>
					<CaseStudy.Client>Oda Ceramics</CaseStudy.Client>
					<CaseStudy.Meta>Studio pottery · 2023 · 9 weeks</CaseStudy.Meta>
				</CaseStudy.Head>
				<CaseStudy.Plate
					fill="#b65f43"
					aria-label="A one-page checkout for the large Tide bowl at €48 with three fields and Bancontact chosen, beside the ash, tide and iron glaze swatches."
				>
					<CeramicsScene />
				</CaseStudy.Plate>
				<CaseStudy.Title>A checkout with three fields and a bowl</CaseStudy.Title>
				<CaseStudy.Facts>
					<CaseStudy.Fact>
						<CaseStudy.FactLabel>Problem</CaseStudy.FactLabel>
						<CaseStudy.FactBody>
							Eleven fields over four pages, and no Bancontact, for buyers who were mostly Belgian
							and mostly on their phones.
						</CaseStudy.FactBody>
					</CaseStudy.Fact>
					<CaseStudy.Fact>
						<CaseStudy.FactLabel>What we built</CaseStudy.FactLabel>
						<CaseStudy.FactBody>
							A one-page checkout that asks only what the courier needs, with the{" "}
							<strong>payment methods buyers already use</strong> first.
						</CaseStudy.FactBody>
					</CaseStudy.Fact>
					<CaseStudy.Fact>
						<CaseStudy.FactLabel>Result</CaseStudy.FactLabel>
						<CaseStudy.FactBody>
							<CaseStudy.Figure>2.1% → 3.4%</CaseStudy.Figure>
							<span>checkout conversion, ninety days before and after</span>
						</CaseStudy.FactBody>
					</CaseStudy.Fact>
				</CaseStudy.Facts>
			</CaseStudy>
		</>
	);
}
