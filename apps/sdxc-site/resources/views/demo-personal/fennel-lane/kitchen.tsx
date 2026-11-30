/**
 * The Kitchen: the recipe tin by the stove, its cards filed behind season dividers with the
 * current season pulled to the front, and a recipe page drawn as one ruled index card with
 * the dated notes from its back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";

import type { Recipe, Season } from "~/resources/views/demo-personal/fennel-lane/things";

import { longDate } from "~/resources/views/demo-personal/fennel-lane/content";
import { annotation, RoomPlate, Trail } from "~/resources/views/demo-personal/fennel-lane/frame";
import { Band, RoomFilters } from "~/resources/views/demo-personal/fennel-lane/parts";
import { RECIPES, SEASONS } from "~/resources/views/demo-personal/fennel-lane/things";

/** The dividers in the tin, in the order they come round. */
const SEASON_KEYS = Object.keys(SEASONS) as Season[];

/** The season the house is in when the demo is drawn, whose cards sit at the front of the tin. */
const IN_SEASON: Season = "winter";

/** An index card's ruling: a red head rule over faint blue lines, in either scheme. */
function cardRuling() {
	return raw({
		backgroundColor: "light-dark(oklch(0.99 0.004 95), oklch(0.93 0.01 95))",
		backgroundImage:
			"linear-gradient(to bottom, transparent 3.1rem, oklch(0.62 0.14 25 / 0.7) 3.1rem 3.2rem, transparent 3.2rem), repeating-linear-gradient(to bottom, transparent 0 1.6rem, oklch(0.6 0.06 240 / 0.25) 1.6rem calc(1.6rem + 1px))",
		backgroundPosition: "0 0, 0 3.2rem",
		color: "oklch(0.24 0.02 60)",
		boxShadow: "0 1px 0 oklch(0.2 0.02 60 / 0.15), 0 10px 22px -14px oklch(0.25 0.04 60 / 0.5)",
	});
}

/**
 * Reads the divider a query opens the tin at.
 *
 * @returns The season, or `null` for the whole tin.
 */
function readSeason(query: URLSearchParams): Season | null {
	let value = query.get("season");
	return SEASON_KEYS.find((season) => season === value) ?? null;
}

namespace KitchenPage {
	export interface Props {
		href: (page?: string) => string;
		query: URLSearchParams;
	}
}

/** The Kitchen's index: the tin opened at every divider, the season we are in first. */
export function KitchenPage(handle: Handle<KitchenPage.Props>) {
	return () => {
		let { href, query } = handle.props;
		let season = readSeason(query);
		let order = [IN_SEASON, ...SEASON_KEYS.filter((key) => key !== IN_SEASON)];
		let dividers = order.filter((key) => season === null || key === season);
		return (
			<>
				<RoomPlate slug="kitchen">
					<RoomFilters
						label="Recipes by season"
						filters={[
							{
								label: "The whole tin",
								href: href("kitchen"),
								count: RECIPES.length,
								current: season === null,
							},
							...SEASON_KEYS.map((key) => ({
								label: SEASONS[key],
								href: `${href("kitchen")}?season=${key}`,
								count: RECIPES.filter((recipe) => recipe.season === key).length,
								current: season === key,
							})),
						]}
					/>
				</RoomPlate>
				<Band label="The recipe tin">
					<div mix={[raw({ display: "grid", gap: "2.75rem" })]}>
						{dividers.map((key) => (
							<section aria-labelledby={`season-${key}`} data-slot={`fennel-lane-divider-${key}`}>
								<div
									mix={[
										raw({
											display: "flex",
											alignItems: "end",
											gap: "1rem",
											borderBlockEnd: "3px solid var(--room-accent)",
										}),
									]}
								>
									<h2
										id={`season-${key}`}
										mix={[
											raw({
												margin: 0,
												padding: "0.5rem 1.25rem 0.35rem",
												fontSize: "1.35rem",
												backgroundColor: "var(--room-accent)",
												color: "light-dark(oklch(0.99 0.01 90), oklch(0.18 0.02 70))",
												borderRadius: "0.5rem 0.5rem 0 0",
											}),
										]}
									>
										{SEASONS[key]}
									</h2>
									{key === IN_SEASON ? (
										<p
											mix={[annotation(), raw({ margin: "0 0 0.5rem", color: "var(--room-ink)" })]}
										>
											In season now
										</p>
									) : null}
								</div>
								<ul
									mix={[
										raw({
											listStyle: "none",
											margin: "1.5rem 0 0",
											padding: 0,
											display: "grid",
											gap: "1.5rem",
											gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 19rem), 1fr))",
										}),
									]}
								>
									{RECIPES.filter((recipe) => recipe.season === key).map((recipe) => (
										<li>
											<RecipeCard recipe={recipe} href={href(`kitchen/${recipe.slug}`)} />
										</li>
									))}
								</ul>
							</section>
						))}
					</div>
				</Band>
			</>
		);
	};
}

/** A recipe as a small index card in the tin: title on the red rule, what it takes underneath. */
function RecipeCard(handle: Handle<{ recipe: Recipe; href: string }>) {
	return () => {
		let { href, recipe } = handle.props;
		return (
			<article
				data-slot="fennel-lane-recipe-card"
				mix={[
					cardRuling(),
					raw({
						position: "relative",
						display: "grid",
						gridTemplateRows: "3.2rem auto",
						minBlockSize: "12rem",
						padding: "0 1.25rem 1rem",
						"&:has(a:focus-visible)": {
							outline: "3px solid var(--ui-brand-ring)",
							outlineOffset: "3px",
						},
					}),
				]}
			>
				<h3
					mix={[
						raw({
							margin: 0,
							alignSelf: "end",
							paddingBlockEnd: "0.45rem",
							fontSize: "1.3rem",
							lineHeight: 1.1,
						}),
					]}
				>
					<a
						href={href}
						mix={[
							raw({
								color: "inherit",
								textDecoration: "none",
								outline: "none",
								"&::after": { content: '""', position: "absolute", inset: 0 },
								"&:hover": { textDecoration: "underline" },
							}),
						]}
					>
						{recipe.title}
					</a>
				</h3>
				<div
					mix={[
						raw({
							fontFamily: "var(--fl-hand)",
							fontSize: "1.02rem",
							lineHeight: "1.6rem",
							paddingBlockStart: "0.05rem",
						}),
					]}
				>
					<p mix={[raw({ margin: 0 })]}>
						{recipe.course} · serves {recipe.serves}
					</p>
					<p mix={[raw({ margin: 0 })]}>
						{recipe.active} hands-on, {recipe.total} all told
					</p>
					<p mix={[raw({ margin: 0, color: "oklch(0.45 0.03 60)" })]}>
						{recipe.ingredients.length} things to get out
					</p>
				</div>
			</article>
		);
	};
}

namespace RecipePage {
	export interface Props {
		recipe: Recipe;
		href: (page?: string) => string;
	}
}

/** One recipe as a full index card: what to get out, what to do, and the notes from the back. */
export function RecipePage(handle: Handle<RecipePage.Props>) {
	return () => {
		let { href, recipe } = handle.props;
		return (
			<>
				<RoomPlate
					slug="kitchen"
					title={recipe.title}
					trail={<Trail href={href} slug="kitchen" />}
					lede={<p mix={[raw({ margin: 0 })]}>{recipe.intro}</p>}
				>
					<dl
						mix={[
							raw({
								margin: "0.5rem 0 0",
								display: "flex",
								flexWrap: "wrap",
								gap: "0.75rem 2rem",
								"& dt": {
									fontFamily: "var(--fl-sans)",
									fontSize: "0.7rem",
									fontWeight: 600,
									letterSpacing: "0.16em",
									textTransform: "uppercase",
									color: "var(--room-ink)",
								},
								"& dd": {
									margin: "0.15rem 0 0",
									fontFamily: "var(--fl-serif)",
									fontSize: "1.1rem",
								},
							}),
						]}
					>
						<div>
							<dt>Serves</dt>
							<dd>{recipe.serves}</dd>
						</div>
						<div>
							<dt>Hands-on</dt>
							<dd>{recipe.active}</dd>
						</div>
						<div>
							<dt>All told</dt>
							<dd>{recipe.total}</dd>
						</div>
						<div>
							<dt>Filed under</dt>
							<dd>
								<a
									href={`${href("kitchen")}?season=${recipe.season}`}
									mix={[raw({ color: "inherit", textUnderlineOffset: "0.2em" })]}
								>
									{SEASONS[recipe.season]}
								</a>
							</dd>
						</div>
					</dl>
				</RoomPlate>
				<Band>
					<div
						mix={[
							raw({
								display: "grid",
								gap: "2.5rem",
								"@media (min-width: 60rem)": {
									gridTemplateColumns: "minmax(0, 1fr) minmax(0, 20rem)",
								},
							}),
						]}
					>
						<article
							data-slot="fennel-lane-recipe"
							mix={[
								cardRuling(),
								raw({
									padding: "0 clamp(1.25rem, 4vw, 2.5rem) 2rem",
									display: "grid",
									gap: "1.5rem 2.5rem",
									alignContent: "start",
									"@media (min-width: 44rem)": {
										gridTemplateColumns: "minmax(0, 15rem) minmax(0, 1fr)",
									},
								}),
							]}
						>
							<p
								mix={[
									annotation(),
									raw({
										gridColumn: "1 / -1",
										margin: 0,
										blockSize: "3.2rem",
										display: "flex",
										alignItems: "end",
										paddingBlockEnd: "0.5rem",
										boxSizing: "border-box",
										color: "oklch(0.5 0.12 25)",
									}),
								]}
							>
								From the tin · {recipe.course}
							</p>
							<section aria-labelledby="recipe-ingredients">
								<h2 id="recipe-ingredients" mix={[raw({ margin: 0, fontSize: "1.25rem" })]}>
									Get out
								</h2>
								<ul
									mix={[
										raw({
											listStyle: "none",
											margin: "0.75rem 0 0",
											padding: 0,
											lineHeight: "1.6rem",
										}),
									]}
								>
									{recipe.ingredients.map((ingredient) => (
										<li
											mix={[
												raw({
													display: "grid",
													gridTemplateColumns: "5.5rem minmax(0, 1fr)",
													gap: "0.75rem",
												}),
											]}
										>
											<span mix={[raw({ fontWeight: 600, fontVariantNumeric: "tabular-nums" })]}>
												{ingredient.amount}
											</span>
											<span mix={[raw({ fontFamily: "var(--fl-serif)" })]}>{ingredient.item}</span>
										</li>
									))}
								</ul>
							</section>
							<section aria-labelledby="recipe-method">
								<h2 id="recipe-method" mix={[raw({ margin: 0, fontSize: "1.25rem" })]}>
									Then
								</h2>
								<ol
									mix={[
										raw({
											margin: "0.75rem 0 0",
											paddingInlineStart: "1.4rem",
											fontFamily: "var(--fl-serif)",
											lineHeight: "1.6rem",
											"& li": { paddingInlineStart: "0.25rem" },
											"& li::marker": { fontWeight: 700, color: "oklch(0.5 0.12 25)" },
										}),
									]}
								>
									{recipe.method.map((step) => (
										<li>{step}</li>
									))}
								</ol>
							</section>
						</article>
						<aside aria-labelledby="recipe-margin" data-slot="fennel-lane-margin">
							<h2
								id="recipe-margin"
								mix={[
									annotation(),
									raw({ margin: 0, fontFamily: "var(--fl-sans)", color: "var(--room-ink)" }),
								]}
							>
								On the back of the card
							</h2>
							<ul
								mix={[
									raw({
										listStyle: "none",
										margin: "1rem 0 0",
										padding: 0,
										display: "grid",
										gap: "1rem",
									}),
								]}
							>
								{recipe.margin.map((line) => (
									<li
										mix={[
											raw({
												padding: "0.9rem 1rem",
												backgroundColor: "light-dark(oklch(0.95 0.06 95), oklch(0.32 0.04 90))",
												rotate: "0.6deg",
												"&:nth-child(even)": { rotate: "-0.8deg" },
											}),
										]}
									>
										<time
											datetime={line.date}
											mix={[
												annotation(),
												raw({ display: "block", fontSize: "0.62rem", color: "var(--room-ink)" }),
											]}
										>
											{longDate(line.date)}
										</time>
										<p
											mix={[
												raw({
													margin: "0.3rem 0 0",
													fontFamily: "var(--fl-hand)",
													fontSize: "1.15rem",
													lineHeight: 1.35,
												}),
											]}
										>
											{line.text}
										</p>
									</li>
								))}
							</ul>
							<p
								mix={[
									raw({
										margin: "1.5rem 0 0",
										fontSize: "0.9rem",
										color: "var(--ui-neutral-fg-muted)",
									}),
								]}
							>
								Also in the tin:{" "}
								{RECIPES.filter((other) => other.slug !== recipe.slug).map((other, index) => (
									<>
										{index > 0 ? ", " : ""}
										<a
											href={href(`kitchen/${other.slug}`)}
											mix={[raw({ color: "var(--room-ink)", textUnderlineOffset: "0.2em" })]}
										>
											{other.title}
										</a>
									</>
								))}
							</p>
						</aside>
					</div>
				</Band>
			</>
		);
	};
}
