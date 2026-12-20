/**
 * The game's English messages, which type every other language's bundle and answer any key a
 * language lacks. Content is named by catalog id, so a building keeps its id in saves while its
 * name changes with the player's language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	language: {
		label: "Language",
		en: "English",
		es: "Español",
	},
	calendar: {
		date: "Y{$year} M{$month} D{$day} {$time}",
	},
	toolbar: {
		tools: "Tools",
		inspect: "Inspect",
		road: "Road",
		grade: "Grade",
		gradeTitle: "Level an area",
		demolish: "Demolish",
		zone: "Zone",
		build: "Build",
		buildTitle: "{$name}, {$cost}",
		time: "Time",
		pause: "Pause",
		speed: "Speed {$speed}",
		overlays: "Overlays",
		zoning: "Zoning",
		electricity: "Electricity",
		water: "Water",
		city: "City",
		save: "Save",
		load: "Load",
		newCity: "New city",
		map: "City map",
	},
	zones: {
		residential: { label: "R", name: "Zone residential" },
		commercial: { label: "C", name: "Zone commercial" },
		industrial: { label: "I", name: "Zone industrial" },
		mixed: { label: "R+C", name: "Zone mixed use" },
		none: { label: "Dezone", name: "Remove zoning" },
	},
	buildings: {
		house: "Detached house",
		apartments: "Apartment block",
		shop: "Corner shop",
		offices: "Office block",
		mixedUse: "Mixed-use building",
		workshop: "Workshop",
		factory: "Factory",
		school: "School",
		clinic: "Clinic",
		generator: "Diesel generator",
		solar: "Solar farm",
		waterPump: "Water pump",
		park: "Park",
		port: "Port",
	},
} as const;
