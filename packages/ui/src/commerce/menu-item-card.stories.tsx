/**
 * Dishes on a restaurant's menu: with a picture and tags, with words alone, and one that is
 * sold out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Badge } from "../components/badge.js";

import { MenuItemCard } from "./menu-item-card.js";

/** A plate drawn in two circles, standing in for the dish's picture. */
function Plate() {
	return () => (
		<svg viewBox="0 0 40 40" aria-hidden="true" mix={css({ display: "block", inlineSize: "100%" })}>
			<circle cx="20" cy="20" r="17" fill="oklch(0.95 0.02 90)" />
			<circle cx="20" cy="20" r="11" fill="oklch(0.72 0.15 45)" />
		</svg>
	);
}

export default {
	menu: () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(auto-fill, minmax(min(20rem, 100%), 1fr))",
				gap: "0.875rem",
			})}
		>
			<MenuItemCard dialog="al-pastor">
				<MenuItemCard.Name>Al pastor trio</MenuItemCard.Name>
				<MenuItemCard.Description>
					Spit-roasted pork, charred pineapple, cilantro and onion.
				</MenuItemCard.Description>
				<MenuItemCard.Meta>
					<MenuItemCard.Price>From $11.50</MenuItemCard.Price>
					<span mix={css({ fontSize: "0.75rem", fontWeight: 700, color: "var(--ui-brand-fg)" })}>
						Popular
					</span>
				</MenuItemCard.Meta>
				<MenuItemCard.Media background="oklch(0.9 0.07 75)">
					<Plate />
				</MenuItemCard.Media>
			</MenuItemCard>
			<MenuItemCard dialog="hongos">
				<MenuItemCard.Name>Hongos trio</MenuItemCard.Name>
				<MenuItemCard.Description>
					Garlic oyster mushrooms, epazote, black beans and cotija.
				</MenuItemCard.Description>
				<MenuItemCard.Meta>
					<MenuItemCard.Price>$10.50</MenuItemCard.Price>
					<Badge color="success" variant="secondary">
						Vegetarian
					</Badge>
				</MenuItemCard.Meta>
				<MenuItemCard.Media background="oklch(0.93 0.05 140)">
					<Plate />
				</MenuItemCard.Media>
			</MenuItemCard>
			<MenuItemCard dialog="horchata">
				<MenuItemCard.Name>Horchata</MenuItemCard.Name>
				<MenuItemCard.Description>Rice, cinnamon and vanilla over ice.</MenuItemCard.Description>
				<MenuItemCard.Meta>
					<MenuItemCard.Price>$4.00</MenuItemCard.Price>
				</MenuItemCard.Meta>
			</MenuItemCard>
			<MenuItemCard dialog="barbacoa" unavailable>
				<MenuItemCard.Name>Sunday barbacoa plate</MenuItemCard.Name>
				<MenuItemCard.Description>
					Lamb steamed overnight in agave leaves, with consommé, chickpeas, warm tortillas and three
					salsas. Served on Sundays until it runs out.
				</MenuItemCard.Description>
				<MenuItemCard.Meta>
					<MenuItemCard.Price>$18.00</MenuItemCard.Price>
					<Badge color="neutral" variant="secondary">
						Sold out
					</Badge>
				</MenuItemCard.Meta>
				<MenuItemCard.Media background="oklch(0.9 0.02 60)">
					<Plate />
				</MenuItemCard.Media>
			</MenuItemCard>
		</div>
	),
} satisfies Stories;
