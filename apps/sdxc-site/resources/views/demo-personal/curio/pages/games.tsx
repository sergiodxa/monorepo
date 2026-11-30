/**
 * Drawer C, games: the library as save slots grouped by status, each with its box, platform
 * and a segmented bar of the hours given to it, filterable by platform and status; and per
 * game its box, the facts, Noor's notes and the save log of dated moments.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { focusVisible, hover } from "@sdxc/u/state";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { Game, GameStatus } from "../data/games";

import { BoxArt } from "../art";
import { findAccession } from "../data/catalogue";
import { labelDate } from "../data/collections";
import { GAME_STATUSES, GAMES } from "../data/games";
import {
	BackTo,
	column,
	display,
	Filters,
	KeptNear,
	mono,
	Pinned,
	Prose,
	RoomHead,
	SERIF,
	SpecimenLabel,
	Stamp,
	Tape,
} from "../parts";

/** The order the statuses are grouped in, the one in the console first. */
const STATUS_ORDER: readonly GameStatus[] = ["playing", "forever", "finished", "shelved"];

/** The most hours any one game has had, which a full playtime bar stands for. */
const MOST_HOURS = Math.max(
	...GAMES.filter((game) => game.unit === "hours").map((game) => game.played),
);

namespace GamesRoom {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The library: totals, two filter rows, and the games as save slots grouped by status. */
export function GamesRoom(handle: Handle<GamesRoom.Props>) {
	return () => {
		let { href, query } = handle.props.context;
		let platforms = [...new Set(GAMES.map((game) => game.platform))];
		let platform = query.get("platform");
		let statusParam = query.get("status");
		let status =
			statusParam !== null && Object.hasOwn(GAME_STATUSES, statusParam)
				? (statusParam as GameStatus)
				: null;
		let shown = GAMES.filter(
			(game) =>
				(platform === null || game.platform === platform) &&
				(status === null || game.status === status),
		);
		let filterHref = (next: { platform?: string | null; status?: string | null }) => {
			let params = new URLSearchParams();
			let p = next.platform === undefined ? platform : next.platform;
			let s = next.status === undefined ? status : next.status;
			if (p !== null) params.set("platform", p);
			if (s !== null) params.set("status", s);
			let search = params.toString();
			return search === "" ? href("games") : `${href("games")}?${search}`;
		};
		let hours = GAMES.filter((game) => game.unit === "hours").reduce(
			(sum, game) => sum + game.played,
			0,
		);
		let plays = GAMES.filter((game) => game.unit === "plays").reduce(
			(sum, game) => sum + game.played,
			0,
		);
		return (
			<div mix={[column()]}>
				<RoomHead collection="games" count={GAMES.length}>
					<p mix={[mono("0.78rem"), raw({ margin: 0, fontWeight: 700 })]}>
						{hours} hours on screens · {plays} plays at the table
					</p>
					<Filters
						collection="games"
						label="Status"
						links={[
							{ label: "Any", href: filterHref({ status: null }), current: status === null },
							...STATUS_ORDER.map((key) => ({
								label: GAME_STATUSES[key].label,
								href: filterHref({ status: key }),
								current: status === key,
								count: GAMES.filter((game) => game.status === key).length,
							})),
						]}
					/>
					<Filters
						collection="games"
						label="Platform"
						links={[
							{ label: "All", href: filterHref({ platform: null }), current: platform === null },
							...platforms.map((name) => ({
								label: name,
								href: filterHref({ platform: name }),
								current: platform === name,
							})),
						]}
					/>
				</RoomHead>
				{shown.length === 0 ? (
					<p
						mix={[
							raw({
								fontFamily: SERIF,
								fontStyle: "italic",
								fontSize: "1.2rem",
								paddingBlock: "2rem",
							}),
						]}
					>
						No game is both. <a href={href("games")}>Show the whole library.</a>
					</p>
				) : null}
				{STATUS_ORDER.filter((key) => shown.some((game) => game.status === key)).map((key) => (
					<section
						aria-labelledby={`curio-games-${key}`}
						data-slot={`curio-games-${key}`}
						mix={[raw({ paddingBlockStart: "2.5rem" })]}
					>
						<h2
							id={`curio-games-${key}`}
							mix={[
								hstack({ gap: 3, align: "baseline" }),
								raw({ margin: "0 0 1rem", flexWrap: "wrap" }),
							]}
						>
							<span mix={[display("2rem")]}>{GAME_STATUSES[key].label}</span>
							<span
								mix={[
									raw({
										fontFamily: SERIF,
										fontStyle: "italic",
										fontWeight: 400,
										color: "var(--curio-muted)",
									}),
								]}
							>
								{GAME_STATUSES[key].meaning}
							</span>
						</h2>
						<ul
							mix={[
								raw({ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.75rem" }),
							]}
						>
							{shown
								.filter((game) => game.status === key)
								.map((game) => (
									<li>
										<SaveSlot game={game} href={href(`games/${game.slug}`)} />
									</li>
								))}
						</ul>
					</section>
				))}
			</div>
		);
	};
}

namespace SaveSlot {
	export interface Props {
		game: Game;
		href: string;
	}
}

/**
 * One game as a save slot: its box, title and verdict, platform and number, and its playtime
 * as a segmented bar; the whole slot is one link that highlights like a menu selection.
 */
function SaveSlot(handle: Handle<SaveSlot.Props>) {
	return () => {
		let { game, href } = handle.props;
		return (
			<a
				href={href}
				mix={[
					raw({
						display: "grid",
						gridTemplateColumns: "4.5rem minmax(0, 1fr)",
						gap: "0.5rem 1.25rem",
						alignItems: "center",
						padding: "0.75rem",
						backgroundColor: "var(--curio-paper)",
						color: "inherit",
						textDecoration: "none",
						border: "2px solid var(--curio-ink)",
						boxShadow: "4px 4px 0 var(--curio-ink)",
					}),
					media("(min-width: 52rem)", raw({ gridTemplateColumns: "4.5rem minmax(0, 1fr) 16rem" })),
					hover(raw({ boxShadow: "4px 4px 0 var(--curio-games)", translate: "-1px -1px" })),
					focusVisible(raw({ outline: "3px solid var(--curio-games)", outlineOffset: "3px" })),
				]}
			>
				<span
					mix={[
						raw({ gridRow: "span 2", display: "block" }),
						media("(min-width: 52rem)", raw({ gridRow: "auto" })),
					]}
				>
					<BoxArt game={game} />
				</span>
				<span mix={[vstack({ gap: 1, align: "start" }), raw({ minInlineSize: 0 })]}>
					<span mix={[mono("0.64rem"), raw({ color: "var(--curio-muted)" })]}>
						{findAccession("games", game.slug)?.number} · {game.platform} · {game.year}
					</span>
					<span mix={[display("clamp(1.25rem, 2.4vw, 1.7rem)"), raw({ lineHeight: 1 })]}>
						{game.title}
					</span>
					<span
						mix={[
							raw({ fontFamily: SERIF, fontStyle: "italic", fontSize: "1rem", lineHeight: 1.35 }),
						]}
					>
						{game.verdict}
					</span>
				</span>
				<Playtime game={game} />
			</a>
		);
	};
}

namespace Playtime {
	export interface Props {
		game: Game;
	}
}

/**
 * Hours as a bar of twenty segments against the most-played game, on a square-root scale so
 * a nine-hour game still shows; a tabletop game counts plays instead and fills by fives.
 */
function Playtime(handle: Handle<Playtime.Props>) {
	return () => {
		let { game } = handle.props;
		let filled =
			game.unit === "hours"
				? Math.max(1, Math.round(Math.sqrt(game.played / MOST_HOURS) * 20))
				: Math.min(20, Math.round(game.played / 5));
		let label = game.unit === "hours" ? `${game.played} hours played` : `${game.played} plays`;
		return (
			<span mix={[vstack({ gap: 1.5, align: "stretch" })]}>
				<span
					role="img"
					aria-label={label}
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns: "repeat(20, 1fr)",
							gap: "2px",
							blockSize: "0.8rem",
						}),
					]}
				>
					{Array.from({ length: 20 }, (_, index) => (
						<span
							mix={[
								raw({
									backgroundColor: index < filled ? "var(--curio-games)" : "var(--curio-rule)",
									outline: index < filled ? "1px solid var(--curio-ink)" : "none",
									outlineOffset: "-1px",
								}),
							]}
						/>
					))}
				</span>
				<span mix={[mono("0.66rem"), raw({ display: "flex", justifyContent: "space-between" })]}>
					<span>{game.unit === "hours" ? "Playtime" : "Plays"}</span>
					<span mix={[raw({ fontWeight: 700 })]}>
						{game.unit === "hours" ? `${game.played} h` : game.played}
					</span>
				</span>
			</span>
		);
	};
}

namespace GamePage {
	export interface Props {
		context: DemoPersonalContext;
		slug: string;
	}
}

/** One game: its box pinned up, the facts on a label, Noor's notes and the save log. */
export function GamePage(handle: Handle<GamePage.Props>) {
	return () => {
		let { context, slug } = handle.props;
		let { href } = context;
		let game = GAMES.find((entry) => entry.slug === slug)!;
		return (
			<div mix={[column()]}>
				<BackTo href={href("games")} label="the library" />
				<div
					mix={[
						raw({ display: "grid", gap: "3rem", paddingBlockStart: "1.5rem" }),
						media(
							"(min-width: 56rem)",
							raw({ gridTemplateColumns: "18rem minmax(0, 1fr)", gap: "4rem" }),
						),
					]}
				>
					<div mix={[vstack({ gap: 6, align: "stretch" })]}>
						<Pinned tilt={-3} mix={[raw({ maxInlineSize: "18rem" })]}>
							<Tape at="top" />
							<div mix={[raw({ boxShadow: "0 24px 40px -26px rgb(0 0 0 / 0.75)" })]}>
								<BoxArt game={game} />
							</div>
						</Pinned>
						<SpecimenLabel collection="games" data-slot="curio-game-label">
							<SpecimenLabel.Number>
								{findAccession("games", game.slug)?.number}
							</SpecimenLabel.Number>
							<SpecimenLabel.Title>{game.platform}</SpecimenLabel.Title>
							<SpecimenLabel.Meta>
								{game.year} · {game.genre}
							</SpecimenLabel.Meta>
							<Playtime game={game} />
							<SpecimenLabel.Meta>In the library since {labelDate(game.added)}</SpecimenLabel.Meta>
						</SpecimenLabel>
					</div>
					<div mix={[vstack({ gap: 7, align: "stretch" }), raw({ minInlineSize: 0 })]}>
						<header mix={[vstack({ gap: 4, align: "start" })]}>
							<Stamp color="var(--curio-annotate)">{GAME_STATUSES[game.status].label}</Stamp>
							<h1 mix={[display("clamp(2.6rem, 7vw, 5.4rem)")]}>{game.title}</h1>
							<p
								mix={[
									raw({
										margin: 0,
										fontFamily: SERIF,
										fontStyle: "italic",
										fontSize: "1.35rem",
										lineHeight: 1.4,
										maxInlineSize: "36rem",
									}),
								]}
							>
								{game.verdict}
							</p>
						</header>
						<Prose paragraphs={game.notes} />
						<section aria-labelledby="curio-save-log" data-slot="curio-save-log">
							<h2
								id="curio-save-log"
								mix={[mono("0.8rem"), raw({ margin: "0 0 1rem", fontWeight: 700 })]}
							>
								Save log
							</h2>
							<ol
								mix={[
									raw({
										listStyle: "none",
										margin: 0,
										padding: 0,
										borderInlineStart: "2px solid var(--curio-ink)",
									}),
								]}
							>
								{game.log.map((entry, index) => (
									<li mix={[raw({ position: "relative", padding: "0 0 1.4rem 1.6rem" })]}>
										<span
											aria-hidden="true"
											mix={[
												raw({
													position: "absolute",
													insetInlineStart: "-0.5rem",
													insetBlockStart: "0.2rem",
													inlineSize: "0.85rem",
													blockSize: "0.85rem",
													rotate: "45deg",
													backgroundColor:
														index === 0 ? "var(--curio-games)" : "var(--curio-paper)",
													border: "2px solid var(--curio-ink)",
												}),
											]}
										/>
										<span
											mix={[
												mono("0.66rem"),
												raw({ display: "block", color: "var(--curio-muted)" }),
											]}
										>
											Save {game.log.length - index} · {labelDate(entry.date)}
										</span>
										<span mix={[raw({ fontSize: "1.05rem" })]}>{entry.note}</span>
									</li>
								))}
							</ol>
						</section>
					</div>
				</div>
				<div mix={[raw({ paddingBlockStart: "3rem" })]}>
					<KeptNear refs={game.related} href={href} />
				</div>
			</div>
		);
	};
}
