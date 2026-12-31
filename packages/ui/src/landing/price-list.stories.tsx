/**
 * A shop's items and prices, joined by dotted leaders: two boards side by side, and one long
 * board with prices that vary.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { PriceList } from "./price-list.js";

/** A bakery's two boards. */
const BAKERY = [
	{
		title: "Bread",
		lead: "From 7 am until it runs out",
		items: [
			["Country sourdough", "$9", "Two-day ferment, big and crackly."],
			["Seeded rye", "$10", "Sunflower, flax and pumpkin seeds."],
			["Olive ciabatta", "$7.50", "Weekends only."],
		],
	},
	{
		title: "Pastry",
		lead: "From 7 am",
		items: [
			["Butter croissant", "$4.25", "Three days from dough to plate."],
			["Cardamom bun", "$4.50", "Our most-asked-for bake."],
			["Almond financier", "$3.75", "Brown butter, crisp edges."],
		],
	},
] as const;

/** A repair shop's services, whose names and prices run long. */
const REPAIRS = [
	["Flat tire", "$18"],
	["Full tune-up, with both wheels trued and every cable replaced", "$145"],
	["Hydraulic brake bleed", "$40 per wheel"],
	["Drivetrain clean", "$60"],
	["Wheel build", "from $95"],
] as const;

export default {
	twoGroups: () => (
		<PriceList>
			{BAKERY.map((group) => (
				<PriceList.Group key={group.title}>
					<PriceList.Header>
						<PriceList.Title>{group.title}</PriceList.Title>
						<PriceList.Lead>{group.lead}</PriceList.Lead>
					</PriceList.Header>
					<PriceList.Items>
						{group.items.map(([name, price, description]) => (
							<PriceList.Item key={name}>
								<PriceList.Name>{name}</PriceList.Name>
								<PriceList.Price>{price}</PriceList.Price>
								<PriceList.Description>{description}</PriceList.Description>
							</PriceList.Item>
						))}
					</PriceList.Items>
				</PriceList.Group>
			))}
		</PriceList>
	),
	longNames: () => (
		<PriceList mix={css({ maxInlineSize: "28rem" })}>
			<PriceList.Group>
				<PriceList.Header>
					<PriceList.Title>Repairs</PriceList.Title>
				</PriceList.Header>
				<PriceList.Items>
					{REPAIRS.map(([name, price]) => (
						<PriceList.Item key={name}>
							<PriceList.Name>{name}</PriceList.Name>
							<PriceList.Price>{price}</PriceList.Price>
						</PriceList.Item>
					))}
				</PriceList.Items>
			</PriceList.Group>
		</PriceList>
	),
} satisfies Stories;
