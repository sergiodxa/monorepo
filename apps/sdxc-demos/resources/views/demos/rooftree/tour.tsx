/**
 * The walk through Rooftree's four main screens, the first band after the hero, where a reader
 * sees what the app does each day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { FeatureBand, LandingHeader, TabbedStage } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";
import {
	CalendarScreen,
	ChoresScreen,
	ListsScreen,
	MealsScreen,
} from "~/resources/views/demos/rooftree/screens";

/**
 * The tour: a rail of four screens beside a sticky phone, switched with native radios,
 * so the band walks the app without a line of script.
 *
 * @returns The render function producing the band.
 */
export function Tour() {
	return () => (
		<FeatureBand
			id="features"
			mix={[renderNearView(890, 1135)]}
			layout="stage"
			stageLabel="Rooftree's screens"
		>
			<LandingHeader>
				<LandingHeader.Eyebrow>How it works</LandingHeader.Eyebrow>
				<LandingHeader.Title>Four screens, one household</LandingHeader.Title>
				<LandingHeader.Description>
					Every list, rota and plan is shared the moment you make it, and{" "}
					<strong>everyone sees who has what</strong> without a group chat.
				</LandingHeader.Description>
			</LandingHeader>
			<FeatureBand.Body>
				<TabbedStage.Item value="lists" defaultChecked>
					<TabbedStage.Tab>
						<TabbedStage.Label>Lists that know who's at the shop</TabbedStage.Label>
						<TabbedStage.Description>
							Whoever is out sees the list by aisle, and everyone at home watches items tick off
							live, so nothing is bought twice.
						</TabbedStage.Description>
					</TabbedStage.Tab>
					<TabbedStage.Panel>
						<ListsScreen />
					</TabbedStage.Panel>
				</TabbedStage.Item>
				<TabbedStage.Item value="chores">
					<TabbedStage.Tab>
						<TabbedStage.Label>Chores that rotate themselves</TabbedStage.Label>
						<TabbedStage.Description>
							Set a chore once and Rooftree passes it along every Monday. The streak shows the
							fairness instead of a debate.
						</TabbedStage.Description>
					</TabbedStage.Tab>
					<TabbedStage.Panel>
						<ChoresScreen />
					</TabbedStage.Panel>
				</TabbedStage.Item>
				<TabbedStage.Item value="calendar">
					<TabbedStage.Tab>
						<TabbedStage.Label>One calendar, a colour each</TabbedStage.Label>
						<TabbedStage.Description>
							School runs, repairs and practice in one week view, each person in their own colour,
							with reminders where they're needed.
						</TabbedStage.Description>
					</TabbedStage.Tab>
					<TabbedStage.Panel>
						<CalendarScreen />
					</TabbedStage.Panel>
				</TabbedStage.Item>
				<TabbedStage.Item value="meals">
					<TabbedStage.Tab>
						<TabbedStage.Label>Meal plans that fill the list</TabbedStage.Label>
						<TabbedStage.Description>
							Plan the week's dinners, pick a cook for each, and add every missing ingredient to the
							groceries in one tap.
						</TabbedStage.Description>
					</TabbedStage.Tab>
					<TabbedStage.Panel>
						<MealsScreen />
					</TabbedStage.Panel>
				</TabbedStage.Item>
			</FeatureBand.Body>
		</FeatureBand>
	);
}
