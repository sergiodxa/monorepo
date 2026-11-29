/**
 * Live preview for `PriceList`: a corner bakery's counter as two boards of items and prices,
 * each name joined to its price by a dotted leader, so the groups sit side by side on a wide
 * container and stack into one column on a narrow one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { PriceList } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<PriceList>
	<PriceList.Group>
		<PriceList.Header>
			<PriceList.Title>Bread</PriceList.Title>
			<PriceList.Lead>From 7 am until it runs out</PriceList.Lead>
		</PriceList.Header>
		<PriceList.Items>
			<PriceList.Item>
				<PriceList.Name>Country sourdough</PriceList.Name>
				<PriceList.Price>$9</PriceList.Price>
				<PriceList.Description>Two-day ferment, big and crackly.</PriceList.Description>
			</PriceList.Item>
			<PriceList.Item>
				<PriceList.Name>Seeded rye</PriceList.Name>
				<PriceList.Price>$10</PriceList.Price>
				<PriceList.Description>Sunflower, flax and pumpkin seeds.</PriceList.Description>
			</PriceList.Item>
		</PriceList.Items>
	</PriceList.Group>
	<PriceList.Group>
		<PriceList.Header>
			<PriceList.Title>Pastry</PriceList.Title>
			<PriceList.Lead>From 7 am</PriceList.Lead>
		</PriceList.Header>
		<PriceList.Items>
			<PriceList.Item>
				<PriceList.Name>Butter croissant</PriceList.Name>
				<PriceList.Price>$4.25</PriceList.Price>
				<PriceList.Description>Three days from dough to plate.</PriceList.Description>
			</PriceList.Item>
			<PriceList.Item>
				<PriceList.Name>Cardamom bun</PriceList.Name>
				<PriceList.Price>$4.50</PriceList.Price>
				<PriceList.Description>Our most-asked-for bake.</PriceList.Description>
			</PriceList.Item>
		</PriceList.Items>
	</PriceList.Group>
</PriceList>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full")]}>
			<PriceList>
				<PriceList.Group>
					<PriceList.Header>
						<PriceList.Title>Bread</PriceList.Title>
						<PriceList.Lead>From 7 am until it runs out</PriceList.Lead>
					</PriceList.Header>
					<PriceList.Items>
						<PriceList.Item>
							<PriceList.Name>Country sourdough</PriceList.Name>
							<PriceList.Price>$9</PriceList.Price>
							<PriceList.Description>Two-day ferment, big and crackly.</PriceList.Description>
						</PriceList.Item>
						<PriceList.Item>
							<PriceList.Name>Seeded rye</PriceList.Name>
							<PriceList.Price>$10</PriceList.Price>
							<PriceList.Description>Sunflower, flax and pumpkin seeds.</PriceList.Description>
						</PriceList.Item>
					</PriceList.Items>
				</PriceList.Group>
				<PriceList.Group>
					<PriceList.Header>
						<PriceList.Title>Pastry</PriceList.Title>
						<PriceList.Lead>From 7 am</PriceList.Lead>
					</PriceList.Header>
					<PriceList.Items>
						<PriceList.Item>
							<PriceList.Name>Butter croissant</PriceList.Name>
							<PriceList.Price>$4.25</PriceList.Price>
							<PriceList.Description>Three days from dough to plate.</PriceList.Description>
						</PriceList.Item>
						<PriceList.Item>
							<PriceList.Name>Cardamom bun</PriceList.Name>
							<PriceList.Price>$4.50</PriceList.Price>
							<PriceList.Description>Our most-asked-for bake.</PriceList.Description>
						</PriceList.Item>
					</PriceList.Items>
				</PriceList.Group>
			</PriceList>
		</div>
	),
};
