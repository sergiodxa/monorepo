/**
 * A menu's categories stuck to the top while it scrolls, with the chip of the section being read
 * marked. The page has more chips than a phone shows, so the row scrolls too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { StoryPage } from "../test/story-page.js";

import { SECTION_BAR_BLOCK_SIZE, SectionBar } from "./section-bar.js";

/** The menu's categories and the dishes each holds. */
const SECTIONS = [
	{ id: "popular", label: "Popular", dishes: ["Lantern bowl", "Spicy tantan", "Karaage", "Gyoza"] },
	{
		id: "ramen",
		label: "Ramen",
		dishes: ["Lantern bowl", "Spicy tantan", "Garden shio", "Smoked miso"],
	},
	{ id: "rice", label: "Rice bowls", dishes: ["Chashu don", "Salmon and roe", "Oyakodon"] },
	{
		id: "small",
		label: "Small plates",
		dishes: ["Gyoza", "Karaage", "Edamame", "Cucumber and sesame"],
	},
	{ id: "sweets", label: "Sweets", dishes: ["Black sesame soft serve", "Yuzu sorbet", "Mochi"] },
	{ id: "drinks", label: "Drinks", dishes: ["Iced hojicha", "Ramune", "Yuzu soda", "Cold brew"] },
];

export default {
	menu: () => (
		<StoryPage>
			<SectionBar id="menu-bar" aria-label="Menu categories">
				{SECTIONS.map((section, index) => (
					<SectionBar.Link key={section.id} section={section.id} current={index === 0}>
						{section.label}
						<SectionBar.Count>{section.dishes.length}</SectionBar.Count>
					</SectionBar.Link>
				))}
			</SectionBar>
			{SECTIONS.map((section) => (
				<section
					key={section.id}
					id={section.id}
					mix={css({ padding: "1rem", scrollMarginBlockStart: SECTION_BAR_BLOCK_SIZE })}
				>
					<h2 mix={css({ margin: "0 0 0.5rem", fontSize: "1.125rem", fontWeight: "600" })}>
						{section.label}
					</h2>
					<ul
						mix={css({ display: "grid", gap: "0.5rem", margin: 0, padding: 0, listStyle: "none" })}
					>
						{section.dishes.map((dish) => (
							<li
								key={dish}
								mix={css({
									padding: "1.25rem 1rem",
									borderRadius: "0.5rem",
									backgroundColor: "var(--ui-neutral-bg-tint)",
								})}
							>
								{dish}
							</li>
						))}
					</ul>
				</section>
			))}
		</StoryPage>
	),
} satisfies Stories;
