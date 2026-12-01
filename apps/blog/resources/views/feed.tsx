/**
 * View for `/`, the Foyer of the house: who the author is, the rooms off the hallway each
 * glimpsed through its newest real content, and "Around the house lately", the chronological
 * `h-feed` of every post (each an `h-entry`) interleaved with what AniList logged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { listStyle, raw } from "@sdxc/u/general";
import { gap, grid, hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, maxIs, mis, p, pbe, pbs } from "@sdxc/u/size";
import { font, leading, text, textTransform, tracking, weight } from "@sdxc/u/typography";
import { Badge, Link } from "@sdxc/ui";
import { landingContainer } from "@sdxc/ui/styles";

import type { FeedViewModel } from "~/app/http/view-models/feed";
import type { Kind } from "~/app/models/kinds";
import type { House } from "~/app/services/house";
import type { Shelves } from "~/app/services/shelves";
import type { RoomSlug } from "~/config/rooms";

import { LISTING_ENTRIES, socialCardVersion } from "~/app/services/social-card";
import { ACTOR_ID } from "~/config/activitypub";
import { PROFILE } from "~/config/profile";
import { ActivityRow } from "~/resources/components/activity-row";
import { ShelfLabel } from "~/resources/components/house/objects";
import { InlinePost } from "~/resources/components/inline-post";
import { entryPrefetch } from "~/resources/components/prefetch-hints";
import { BlogLayout } from "~/resources/layouts/blog";
import { FoyerDoors } from "~/resources/views/house/foyer";
import { shortDate } from "~/resources/views/house/room";
import routes from "~/routes/web";

/**
 * Shapes the Foyer's model consumed by the view renderer.
 */
export namespace FeedView {
	/**
	 * One post entry in the activity list.
	 */
	export interface ActivityItem {
		href: string;
		label: string;
		date: string;
		preview: boolean;
		/** Which emoji the row leads with; a bookmark's `href` is marked up as `u-bookmark-of`. */
		kind: Kind;
		/** A note's or TIL's content, read in the row with the date linking to `href`. */
		inline?: FeedViewModel.Inline;
	}

	/**
	 * Contains all data required to render the Foyer.
	 */
	export interface Model {
		/** The author's posts, newest first, which the social card versions from. */
		activity: Array<ActivityItem>;
		/** The posts interleaved with dated outside activity, newest first. */
		lately: Array<FeedViewModel.Lately>;
		house: House.Contents;
		shelves: Shelves;
		/** The rooms with something in them, in hallway order. */
		open: Array<RoomSlug>;
	}
}

/** The personal pages off the hallway that are not rooms, as the Foyer's directory lists them. */
const PERSONAL_PAGES: Array<{ href: string; label: string; note: string }> = [
	{ href: routes.about.href(), label: "About", note: "Who I am and how I got here" },
	{ href: routes.now.href(), label: "Now", note: "What I am focused on these days" },
	{ href: routes.uses.href(), label: "Uses", note: "The tools on my desk" },
	{ href: routes.resume.href(), label: "Résumé", note: "Where I have worked" },
	{ href: routes.apps.href(), label: "Apps", note: "What I ship to the App Store" },
	{ href: routes.sponsors.href(), label: "Sponsors", note: "Who keeps the lights on" },
];

/**
 * Builds the Foyer: the introduction beside the personal pages, the rooms' doors, then the
 * activity list as an `h-feed` whose posts stay `h-entry` rows exactly as before.
 */
export function FeedView() {
	return ({ model, assets }: { model: FeedView.Model; assets: DocumentAssets }) => (
		<BlogLayout
			assets={assets}
			title={PROFILE.name}
			description={PROFILE.summary}
			activePath="/"
			activity={ACTOR_ID}
			room="foyer"
			wide
			card={{
				path: "/",
				version: socialCardVersion(
					...model.activity
						.slice(0, LISTING_ENTRIES)
						.flatMap((item) => [item.href, item.label, item.date]),
				),
			}}
		>
			<main mix={[mf("h-feed")]}>
				<div mix={[landingContainer(), vstack({ gap: 14 }), pbs(4), pbe(12)]}>
					<div
						mix={[
							grid(),
							gap(10),
							media(
								"(min-width: 56rem)",
								raw({ gridTemplateColumns: "minmax(0, 7fr) minmax(0, 4fr)", alignItems: "end" }),
							),
						]}
					>
						<header mix={[vstack({ gap: 5 })]}>
							<p
								mix={[
									m(0),
									font("sans"),
									text("xs"),
									textTransform("uppercase"),
									tracking("widest"),
									fg("neutral.muted"),
								]}
							>
								Welcome in
							</p>
							<h1
								mix={[
									mf("p-name"),
									m(0),
									font("serif"),
									text("6xl"),
									leading("none"),
									weight("semibold"),
								]}
							>
								Sergio Xalambrí
							</h1>
							<p mix={[m(0), font("serif"), text("xl"), leading("relaxed"), maxIs("38rem")]}>
								Web Developer from Buenos Aires with 10+ years of experience. I work at
								<strong> Daffy</strong> and maintain several open-source libraries around React
								Router and OAuth2.
							</p>
							<p
								mix={[
									m(0),
									font("serif"),
									text("lg"),
									leading("relaxed"),
									maxIs("38rem"),
									fg("neutral.muted"),
								]}
							>
								This is my home on the web. Writing about software lives in the Study, but the house
								also keeps what I build, what I am learning, the stories I write and read, and the
								things I watch and listen to.
							</p>
							<p mix={[m(0), font("sans"), text("sm"), fg("neutral.muted")]}>
								Subscribe with <Link href={routes.rss.feed.href()}>RSS</Link>,{" "}
								<Link href={routes.atom.feed.href()}>Atom</Link>, or{" "}
								<Link href={routes.jsonFeed.feed.href()}>JSON Feed</Link>.
							</p>
						</header>
						<PersonalPages />
					</div>

					<FoyerDoors house={model.house} shelves={model.shelves} open={model.open} />

					<AroundTheHouse lately={model.lately} />
				</div>
			</main>
		</BlogLayout>
	);
}

/**
 * The personal pages as a short directory on a sheet of ivory paper, the way a note by the
 * door says where everything is.
 */
function PersonalPages(_handle: Handle) {
	return () => (
		<nav
			aria-label="About me"
			mix={[
				vstack({ gap: 3 }),
				p(6),
				raw({
					background: "var(--room-paper)",
					color: "var(--room-ink)",
					boxShadow: "var(--room-shadow)",
					transform: "rotate(0.6deg)",
					borderRadius: "0.15rem",
				}),
			]}
		>
			<span mix={[font("hand"), text("xl")]}>Around the house</span>
			<ul mix={[m(0), p(0), listStyle("none"), vstack({ gap: 2 })]}>
				{PERSONAL_PAGES.map((page) => (
					<li key={page.href}>
						<a
							href={page.href}
							mix={[
								hstack({ gap: 2, align: "baseline" }),
								raw({
									flexWrap: "wrap",
									color: "var(--room-ink)",
									textDecoration: "none",
									"&:hover > span:first-child, &:focus-visible > span:first-child": {
										textDecorationColor: "var(--room-red-ink)",
									},
								}),
							]}
						>
							<span
								mix={[
									font("serif"),
									text("lg"),
									raw({
										textDecorationLine: "underline",
										textDecorationColor: "var(--room-rule)",
										textDecorationThickness: "1.5px",
										textUnderlineOffset: "0.2em",
									}),
								]}
							>
								{page.label}
								<span aria-hidden="true"> →</span>
							</span>
							<span mix={[font("serif"), text("sm"), raw({ color: "var(--room-ink-muted)" })]}>
								{page.note}
							</span>
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
}

/**
 * "Around the house lately": every post as an `h-entry` row, as the home page always listed
 * them, with what AniList logged between them as plain rows that link out and claim nothing
 * the author published.
 */
function AroundTheHouse(handle: Handle<{ lately: Array<FeedViewModel.Lately> }>) {
	return () => (
		<section aria-labelledby="lately" mix={[vstack({ gap: 5 }), maxIs("60rem")]}>
			<ShelfLabel id="lately">Around the house lately</ShelfLabel>
			<ol mix={[m(0), p(0), listStyle("none"), grid(), gap(4)]}>
				{handle.props.lately.map((row, index) =>
					row.type === "post" ? (
						<ActivityRow
							key={row.item.href + String(index)}
							kind={row.item.kind}
							href={row.item.href}
							date={row.item.date}
							prefetch={entryPrefetch(index, row.item.href)}
							mix={[mf("h-entry")]}
							inline={row.item.inline ? <InlinePost {...row.item.inline} /> : undefined}
							linkMix={[
								row.item.inline
									? mf("u-url")
									: mf(row.item.kind === "bookmark" ? "u-bookmark-of" : "u-url", "p-name"),
							]}
							dateMix={[mf("dt-published")]}
							badge={
								row.item.preview ? (
									<Badge color="warning" variant="secondary" mix={[mis(2)]}>
										Preview
									</Badge>
								) : undefined
							}
						>
							{row.item.label}
						</ActivityRow>
					) : (
						<li
							key={row.item.href + String(index)}
							mix={[hstack({ gap: 3, align: "baseline" }), font("serif"), fg("neutral.muted")]}
						>
							<span aria-hidden="true">{row.item.medium === "anime" ? "📼" : "📚"}</span>
							<span>
								<a href={row.item.href} rel="noopener" mix={[fg("neutral.emphasis")]}>
									{row.item.label}
								</a>{" "}
								<time dateTime={row.item.date} mix={[font("sans"), text("xs")]}>
									{shortDate(Date.parse(row.item.date))}
								</time>
							</span>
						</li>
					),
				)}
			</ol>
		</section>
	);
}
