/**
 * A recipe on a ruled index card: with the notes from the back of the card in a column of their own,
 * and a small card with only what to get out and what to do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { HeadingScope } from "../components/heading-scope.js";

import { RecipeCard } from "./recipe-card.js";

/** What the soup takes. */
const INGREDIENTS = [
	{ amount: "40 g", item: "butter" },
	{ amount: "3", item: "leeks, sliced" },
	{ amount: "500 g", item: "floury potatoes" },
	{ amount: "1 l", item: "light stock" },
];

/** What the dressing takes. */
const DRESSING = [
	{ amount: "1 tbsp", item: "Dijon mustard" },
	{ amount: "2 tbsp", item: "cider vinegar" },
	{ amount: "90 ml", item: "olive oil" },
];

export default {
	withNotes: () => (
		<HeadingScope level={2}>
			<RecipeCard>
				<RecipeCard.Title>Leek and potato soup</RecipeCard.Title>
				<RecipeCard.Meta>
					<div>
						<dt>Serves</dt>
						<dd>4</dd>
					</div>
					<div>
						<dt>Hands-on</dt>
						<dd>20 min</dd>
					</div>
					<div>
						<dt>All told</dt>
						<dd>50 min</dd>
					</div>
				</RecipeCard.Meta>
				<RecipeCard.Heading>Get out</RecipeCard.Heading>
				<RecipeCard.Ingredients items={INGREDIENTS}>
					{(ingredient) => (
						<RecipeCard.Ingredient key={ingredient.item}>
							<RecipeCard.Amount>{ingredient.amount}</RecipeCard.Amount>
							<span>{ingredient.item}</span>
						</RecipeCard.Ingredient>
					)}
				</RecipeCard.Ingredients>
				<RecipeCard.Heading>Then</RecipeCard.Heading>
				<RecipeCard.Method>
					<li>Sweat the leeks in the butter until soft.</li>
					<li>Add the potatoes and stock; simmer 25 minutes.</li>
					<li>Blend half, stir it back, season.</li>
				</RecipeCard.Method>
				<RecipeCard.Margin aria-label="On the back of the card">
					<RecipeCard.Note>
						<time datetime="2025-12-02">2 Dec 2025</time>
						<p>More pepper than you think.</p>
					</RecipeCard.Note>
					<RecipeCard.Note>
						<time datetime="2026-01-14">14 Jan 2026</time>
						<p>A spoon of crème fraîche at the end.</p>
					</RecipeCard.Note>
				</RecipeCard.Margin>
			</RecipeCard>
		</HeadingScope>
	),
	short: () => (
		<HeadingScope level={2}>
			<RecipeCard mix={css({ maxInlineSize: "30rem" })}>
				<RecipeCard.Title>Mustard dressing</RecipeCard.Title>
				<RecipeCard.Heading>Get out</RecipeCard.Heading>
				<RecipeCard.Ingredients items={DRESSING}>
					{(ingredient) => (
						<RecipeCard.Ingredient key={ingredient.item}>
							<RecipeCard.Amount>{ingredient.amount}</RecipeCard.Amount>
							<span>{ingredient.item}</span>
						</RecipeCard.Ingredient>
					)}
				</RecipeCard.Ingredients>
				<RecipeCard.Heading>Then</RecipeCard.Heading>
				<RecipeCard.Method>
					<li>Shake it all in the mustard jar.</li>
					<li>Taste it on a leaf, and salt it.</li>
				</RecipeCard.Method>
			</RecipeCard>
		</HeadingScope>
	),
} satisfies Stories;
