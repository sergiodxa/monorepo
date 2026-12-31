/**
 * Live preview for `RecipeCard`: a soup on a ruled index card, the facts under the head rule,
 * the ingredients drawn from their items beside the numbered method, and the notes from the
 * back of the card in a column of their own on a wide card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { HeadingScope } from "@sdxc/ui";
import { RecipeCard } from "@sdxc/ui/personal/recipe-card";

/** The source the page shows, matching the markup below. */
const CODE = `import { RecipeCard } from "@sdxc/ui/personal";

<RecipeCard>
	<RecipeCard.Title>Leek and potato soup</RecipeCard.Title>
	<RecipeCard.Meta>
		<div><dt>Serves</dt><dd>4</dd></div>
		<div><dt>Hands-on</dt><dd>20 min</dd></div>
		<div><dt>All told</dt><dd>50 min</dd></div>
	</RecipeCard.Meta>
	<RecipeCard.Heading>Get out</RecipeCard.Heading>
	<RecipeCard.Ingredients items={ingredients}>
		{(ingredient) => (
			<RecipeCard.Ingredient>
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
	</RecipeCard.Margin>
</RecipeCard>`;

/** What the soup takes. */
const INGREDIENTS = [
	{ amount: "40 g", item: "butter" },
	{ amount: "3", item: "leeks, sliced" },
	{ amount: "500 g", item: "floury potatoes" },
	{ amount: "1 l", item: "light stock" },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "64rem", paddingBlock: "1.5rem" })]}>
			<HeadingScope level={3}>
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
							<RecipeCard.Ingredient>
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
		</div>
	),
};
