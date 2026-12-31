/**
 * A destination search whose suggestions open on focus and narrow as you type, in its own field
 * and bare inside a search bar that draws the edge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import {
	BuildingIcon,
	LandmarkIcon,
	MapPinIcon,
	MountainIcon,
	TreePalmIcon,
	TreePineIcon,
} from "@sdxc/icons";
import { rounded } from "@sdxc/u/effects";

import { Autocomplete } from "./autocomplete.js";
import { Button } from "./button.js";

/** One place, with the glyph its kind of stay reads as. */
interface Destination {
	id: string;
	name: string;
	blurb: string;
	Icon: typeof MapPinIcon;
}

/** Six places, in the order the list suggests them. */
const DESTINATIONS: Destination[] = [
	{ id: "brl", name: "Brightwater Lake", blurb: "Lakeside cabins, 2 h away", Icon: TreePineIcon },
	{ id: "cap", name: "Calder Peaks", blurb: "Ski town in the north", Icon: MountainIcon },
	{ id: "sor", name: "Sorrel Bay", blurb: "Beach houses and coves", Icon: TreePalmIcon },
	{ id: "ost", name: "Old Stonegate", blurb: "Historic quarter, walkable", Icon: LandmarkIcon },
	{ id: "har", name: "Harbour District", blurb: "City lofts near the water", Icon: BuildingIcon },
	{ id: "fen", name: "Fenwick Hollow", blurb: "Village in the hills", Icon: MapPinIcon },
];

/** The search over {@link DESTINATIONS}, in the variant a story asks for; `open` shows its list. */
function DestinationSearch(
	handle: Handle<{ id: string; variant?: "field" | "bare"; open?: boolean }>,
) {
	return () => (
		<Autocomplete
			id={handle.props.id}
			name="where"
			label="Where to?"
			placeholder="Search destinations"
			valueName="placeId"
			variant={handle.props.variant}
			data-story-press={handle.props.open ? "" : undefined}
		>
			<Autocomplete.Heading>Suggested destinations</Autocomplete.Heading>
			<Autocomplete.Empty>No places match</Autocomplete.Empty>
			<Autocomplete.List items={DESTINATIONS}>
				{(place) => (
					<Autocomplete.Option
						key={place.id}
						value={place.id}
						label={place.name}
						description={place.blurb}
					>
						<place.Icon />
					</Autocomplete.Option>
				)}
			</Autocomplete.List>
		</Autocomplete>
	);
}

export default {
	destinations: () => (
		<form method="get" action="/stays" mix={css({ maxInlineSize: "24rem" })}>
			<DestinationSearch id="where" />
		</form>
	),
	open: () => (
		<form method="get" action="/stays" mix={css({ maxInlineSize: "24rem" })}>
			<DestinationSearch id="open-where" open />
		</form>
	),
	insideASearchBar: () => (
		<form
			method="get"
			action="/stays"
			mix={css({
				display: "flex",
				alignItems: "center",
				gap: "0.75rem",
				maxInlineSize: "28rem",
				padding: "0.5rem 0.5rem 0.5rem 1.25rem",
				border: "1px solid var(--ui-neutral-border)",
				borderRadius: "999px",
				"& > :first-child": { flex: "1", minInlineSize: 0 },
			})}
		>
			<DestinationSearch id="bar-where" variant="bare" />
			<Button type="submit" mix={rounded("full")}>
				Search
			</Button>
		</form>
	),
} satisfies Stories;
