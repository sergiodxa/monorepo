/**
 * Live preview for `Autocomplete`: a stays app's "Where to?" field over six destinations, each
 * with an icon and a line on what it is, suggested before typing and filtered as you type.
 * The picked destination's id rides along in a hidden `placeId` field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	BuildingIcon,
	LandmarkIcon,
	MapPinIcon,
	MountainIcon,
	TreePalmIcon,
	TreePineIcon,
} from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { Autocomplete } from "@sdxc/ui/autocomplete";

/** The source the page shows, matching the markup below apart from the full option list. */
const CODE = `<form method="get" action="/stays">
	<Autocomplete
		id="where"
		name="where"
		label="Where to?"
		placeholder="Search destinations"
		valueName="placeId"
	>
		<Autocomplete.Heading>Suggested destinations</Autocomplete.Heading>
		<Autocomplete.Empty>No places match</Autocomplete.Empty>
		<Autocomplete.List items={destinations}>
			{(place) => (
				<Autocomplete.Option key={place.id} value={place.id} label={place.name} description={place.blurb}>
					<place.Icon />
				</Autocomplete.Option>
			)}
		</Autocomplete.List>
	</Autocomplete>
</form>`;

/** One invented destination, with the glyph its kind of stay reads as. */
interface Destination {
	id: string;
	name: string;
	blurb: string;
	Icon: typeof MapPinIcon;
}

/** Six invented destinations. */
const DESTINATIONS: Array<Destination> = [
	{ id: "brl", name: "Brightwater Lake", blurb: "Lakeside cabins, 2 h away", Icon: TreePineIcon },
	{ id: "cap", name: "Calder Peaks", blurb: "Ski town in the north", Icon: MountainIcon },
	{ id: "sor", name: "Sorrel Bay", blurb: "Beach houses and coves", Icon: TreePalmIcon },
	{ id: "ost", name: "Old Stonegate", blurb: "Historic quarter, walkable", Icon: LandmarkIcon },
	{ id: "har", name: "Harbour District", blurb: "City lofts near the water", Icon: BuildingIcon },
	{ id: "fen", name: "Fenwick Hollow", blurb: "Village in the hills", Icon: MapPinIcon },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<form
			method="get"
			action="#stays"
			mix={[raw({ inlineSize: "100%", maxInlineSize: "24rem", paddingBlock: "1.5rem" })]}
		>
			<Autocomplete
				id="preview-where"
				name="where"
				label="Where to?"
				placeholder="Search destinations"
				valueName="placeId"
			>
				<Autocomplete.Heading>Suggested destinations</Autocomplete.Heading>
				<Autocomplete.Empty />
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
		</form>
	),
};
