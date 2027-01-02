/**
 * The house's things: projects on the Workshop bench by how finished they are, recipe cards
 * in the Kitchen box by season, photograph albums in the Gallery, and the boxes in the Attic.
 * Each keeps the fields its own room needs, so no room borrows another's shape.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How finished a project is, in the order the Workshop shows them. */
export const STATUSES = {
	bench: "On the bench",
	use: "In daily use",
	shelved: "Shelved",
} as const;

/** One project status. */
export type Status = keyof typeof STATUSES;

/** One dated line in a project's build log. */
export interface LogLine {
	date: string;
	text: string;
}

/** One project in the Workshop. */
export interface Project {
	slug: string;
	name: string;
	/** What it is, in one line, as the tag tied to it says. */
	tag: string;
	status: Status;
	started: string;
	/** Who it is for and why it exists. */
	purpose: string;
	materials: readonly string[];
	log: readonly LogLine[];
	/** What building it taught, for the bottom of the bench card. */
	lesson: string;
}

/** Every project, in the order they hang on the pegboard. */
export const PROJECTS: readonly Project[] = [
	{
		slug: "proofing-box",
		name: "Proofing Box",
		tag: "A shoebox that keeps dough at 26°C",
		status: "bench",
		started: "2026-09-14",
		purpose:
			"My kitchen drops to 15°C from November and the Tuesday loaf stops rising. This keeps the dough warm without heating the whole house.",
		materials: [
			"A boot box lined with cork",
			"Seed-tray heat mat",
			"Microcontroller",
			"MicroPython",
		],
		log: [
			{
				date: "2026-11-12",
				text: "Two weeks at 26°C, plus or minus half a degree. Moved the sensor to dough height.",
			},
			{
				date: "2026-10-20",
				text: "Holding 27°C instead of 26°C. Warm air pools under the lid; the sensor was taped there.",
			},
			{
				date: "2026-10-02",
				text: "First loaf proved in the box. Rose in four hours instead of seven.",
			},
			{ date: "2026-09-14", text: "Cut a hole in the boot box. Started." },
		],
		lesson: "Measure where the thing is, not where it is convenient to tape the sensor.",
	},
	{
		slug: "fennel-lane",
		name: "This house",
		tag: "The website you are standing in",
		status: "bench",
		started: "2026-04-03",
		purpose:
			"A home for everything I make, arranged by where it belongs instead of when I made it. Built by hand, drawn in SVG, served with no script it can do without.",
		materials: ["Hand-drawn SVG", "Server-rendered HTML", "A logbook instead of a feed"],
		log: [
			{
				date: "2026-10-28",
				text: "Hung the second photograph album. The landing finally feels like a gallery.",
			},
			{
				date: "2026-07-14",
				text: "The lights now come on when you point at a room. Kept them off for people who prefer less motion.",
			},
			{ date: "2026-06-02", text: "Opened the front door. Seven rooms, one logbook." },
			{ date: "2026-04-03", text: "Drew the house on graph paper at the kitchen table." },
		],
		lesson: "A room is a better unit than a category: it can have its own furniture.",
	},
	{
		slug: "quire",
		name: "Quire",
		tag: "Imposes a PDF into signatures for binding",
		status: "use",
		started: "2025-02-20",
		purpose:
			"Hand bookbinding needs the pages of a PDF rearranged onto sheets so that, folded, they come out in order. Quire does that, and shows you a folding preview first.",
		materials: ["TypeScript", "A PDF library", "An upside-down printer"],
		log: [
			{
				date: "2026-03-09",
				text: "Added 'my printer is like this' for short-edge duplex. Most-used setting since.",
			},
			{ date: "2025-09-01", text: "Folding preview: each sheet drawn as it will be folded." },
			{ date: "2025-04-11", text: "First zine printed with it, by someone I have never met." },
			{ date: "2025-02-20", text: "A script that worked for eight-page signatures only." },
		],
		lesson: "The setting with the silliest name is the one people needed most.",
	},
	{
		slug: "seed-ledger",
		name: "Seed Ledger",
		tag: "The street's seed swap, as one page",
		status: "use",
		started: "2024-02-05",
		purpose:
			"Twenty-odd households on Fennel Lane swap seeds every spring. The ledger is one form and one table: who has what, who wants what, what changed hands.",
		materials: ["SQLite", "One HTML form", "No accounts"],
		log: [
			{ date: "2026-03-18", text: "Third spring. Forty-one swaps, nobody asked how it works." },
			{ date: "2025-03-02", text: "Fixed the day-late bug east of the river. Timezones." },
			{
				date: "2024-02-05",
				text: "Replaced the shared spreadsheet that kept getting sorted by accident.",
			},
		],
		lesson: "A tool used once a year must be exactly where people left it.",
	},
	{
		slug: "tide-clock",
		name: "Tide Clock",
		tag: "A wall clock with one hand, for the tide",
		status: "shelved",
		started: "2025-07-08",
		purpose:
			"A clock for the bathroom wall that shows where the tide is on the beach I walk in January. Works; ugly; waiting for a better case.",
		materials: ["A clock movement", "A tide table, by hand", "Plywood"],
		log: [
			{
				date: "2025-10-30",
				text: "Shelved until I can make a case that isn't plywood and regret.",
			},
			{ date: "2025-08-21", text: "Keeps the tide to within twenty minutes over a month." },
			{
				date: "2025-07-08",
				text: "Took apart a quartz clock. Slowed it down to one turn every 12h 25m.",
			},
		],
		lesson: "Done is a mechanism; finished is a case.",
	},
	{
		slug: "pressboard",
		name: "Pressboard",
		tag: "A book press from two chopping boards",
		status: "use",
		started: "2025-01-04",
		purpose:
			"A book needs pressing flat while the glue dries. A real press costs more than everything else I own for binding. This is two chopping boards and four bolts.",
		materials: ["Two chopping boards", "Four carriage bolts", "Wing nuts"],
		log: [
			{
				date: "2025-06-15",
				text: "Thirty books pressed. One board has a crack that I have decided is character.",
			},
			{ date: "2025-01-04", text: "Drilled four holes, very carefully, on the kitchen floor." },
		],
		lesson: "Most tools are two flat things and a way to push them together.",
	},
];

/** The seasons the card box is divided by, in the order they come round. */
export const SEASONS = {
	winter: "Winter",
	spring: "Spring",
	summer: "Summer",
	"all-year": "All year",
} as const;

/** One divider in the card box. */
export type Season = keyof typeof SEASONS;

/** One ingredient line on a recipe card. */
export interface Ingredient {
	amount: string;
	item: string;
}

/** One recipe card in the Kitchen. */
export interface Recipe {
	slug: string;
	title: string;
	season: Season;
	/** Which shelf of the kitchen it belongs to: bread, soup, sweet or preserve. */
	course: string;
	serves: string;
	/** Hands-on time and the whole wait, as the card writes them. */
	active: string;
	total: string;
	intro: string;
	ingredients: readonly Ingredient[];
	method: readonly string[];
	/** The dated notes on the back of the card. */
	margin: readonly LogLine[];
}

/** Every recipe card, in the order they stand in the box. */
export const RECIPES: readonly Recipe[] = [
	{
		slug: "fennel-and-white-bean-soup",
		title: "Fennel and white bean soup",
		season: "winter",
		course: "Soup",
		serves: "4, or 2 twice",
		active: "20 min",
		total: "50 min",
		intro:
			"The soup the lane is named for, more or less. Sweet, a little aniseed, thick enough to stand a spoon in by the second day.",
		ingredients: [
			{ amount: "2 bulbs", item: "fennel, sliced, fronds kept" },
			{ amount: "1", item: "onion, diced" },
			{ amount: "3 cloves", item: "garlic" },
			{ amount: "2 tins", item: "white beans, with their liquid" },
			{ amount: "1 litre", item: "stock" },
			{ amount: "1", item: "lemon, zest and juice" },
			{ amount: "to finish", item: "good olive oil, black pepper" },
		],
		method: [
			"Soften the onion and fennel slowly in olive oil with a pinch of salt, about fifteen minutes. They should go golden at the edges, not brown.",
			"Add the garlic for a minute, then the beans with their liquid and the stock. Simmer for twenty minutes.",
			"Blend half of it and stir it back in, so it is creamy with whole beans through it.",
			"Finish with lemon zest and juice, pepper, the chopped fronds and more oil than seems right.",
		],
		margin: [
			{ date: "2026-11-02", text: "Better with a parmesan rind in the simmer. Fish it out after." },
			{ date: "2025-12-10", text: "Pell says a pinch of chilli. Pell is right." },
		],
	},
	{
		slug: "rhubarb-on-toast",
		title: "Roast rhubarb on buttered toast",
		season: "spring",
		course: "Sweet",
		serves: "2",
		active: "5 min",
		total: "25 min",
		intro:
			"The first thing worth eating from the garden every year, and a breakfast that feels like an occasion.",
		ingredients: [
			{ amount: "4 stalks", item: "forced rhubarb, in finger lengths" },
			{ amount: "2 tbsp", item: "honey" },
			{ amount: "1", item: "orange, zest only" },
			{ amount: "2 slices", item: "the Tuesday loaf, thick" },
			{ amount: "plenty", item: "salted butter" },
		],
		method: [
			"Lay the rhubarb in one layer in a dish, drizzle the honey, scatter the zest.",
			"Roast at 190°C for fifteen to twenty minutes, until tender but still holding its shape.",
			"Toast the bread, butter it generously, and spoon the rhubarb and its pink juice over.",
		],
		margin: [
			{ date: "2026-03-29", text: "First pull of the year. Still too sour; more honey next time." },
		],
	},
	{
		slug: "quick-pickled-fennel",
		title: "Quick-pickled fennel",
		season: "summer",
		course: "Preserve",
		serves: "1 jar",
		active: "10 min",
		total: "1 day",
		intro:
			"For the week in August when the fennel all bolts at once and the neighbours stop answering the door.",
		ingredients: [
			{ amount: "2 bulbs", item: "fennel, shaved thin" },
			{ amount: "200 ml", item: "cider vinegar" },
			{ amount: "100 ml", item: "water" },
			{ amount: "1 tbsp", item: "sugar" },
			{ amount: "2 tsp", item: "salt" },
			{ amount: "1 tsp", item: "fennel seeds, toasted" },
		],
		method: [
			"Pack the shaved fennel into a clean jar.",
			"Warm the vinegar, water, sugar, salt and seeds until dissolved, then pour over the fennel.",
			"Cool, lid, and leave in the fridge a day. Keeps a month, never lasts one.",
		],
		margin: [{ date: "2026-08-30", text: "Made six jars. Gave away five. Regret nothing." }],
	},
	{
		slug: "tuesday-loaf",
		title: "The Tuesday loaf",
		season: "all-year",
		course: "Bread",
		serves: "1 loaf",
		active: "30 min",
		total: "26 hours",
		intro:
			"The loaf I bake every Tuesday, written down so many times the card is mostly margin. A tin loaf: no banneton, no scoring anxiety.",
		ingredients: [
			{ amount: "100 g", item: "active starter" },
			{ amount: "390 g", item: "water, at 78% hydration" },
			{ amount: "400 g", item: "strong white flour" },
			{ amount: "100 g", item: "wholemeal flour" },
			{ amount: "10 g", item: "salt" },
		],
		method: [
			"Monday night, feed the starter so it peaks by morning.",
			"Tuesday morning, mix everything but the salt and leave half an hour. Add the salt with a splash of water and squeeze it through.",
			"Four sets of stretch and fold, half an hour apart, then leave it in the Proofing Box until it has grown by half.",
			"Shape, drop it in a buttered tin, and prove until it domes over the rim.",
			"Bake at 230°C for 40 minutes, out of the tin for the last ten. Cool completely, which is the hard part.",
		],
		margin: [
			{ date: "2026-11-27", text: "Up to 78%. The cold kitchen wants a looser dough." },
			{
				date: "2025-06-03",
				text: "No more overnight retard. Too sour. Tuesday is not a sour day.",
			},
			{ date: "2025-01-21", text: "Swapped 50 g of white for wholemeal. Keep." },
		],
	},
];

/** The scene a drawn photograph composes, which decides its shapes. */
export type Scene = "shore" | "plot" | "roofs" | "still";

/** One photograph in an album, drawn from a seed. */
export interface Photo {
	seed: number;
	scene: Scene;
	caption: string;
	/** Whether the photograph hangs wide, tall or square. */
	shape: "wide" | "tall" | "square";
}

/** One album in the Gallery. */
export interface Album {
	slug: string;
	title: string;
	place: string;
	when: string;
	/** The wall text hung beside the album's first photograph. */
	note: string;
	/** Four colours the album's photographs are printed in: sky, ground, subject, ink. */
	palette: readonly [string, string, string, string];
	photos: readonly Photo[];
}

/** Every album, in the order they hang along the landing. */
export const ALBUMS: readonly Album[] = [
	{
		slug: "the-allotment-year",
		title: "The allotment year",
		place: "Plot 14, the allotments behind the lane",
		when: "October 2025 to September 2026",
		note: "One plot, photographed from the same corner on the first Sunday of every month. The shed in the fourth picture belongs to R. Okonjo and is usually tidier.",
		palette: [
			"oklch(0.9 0.04 95)",
			"oklch(0.62 0.09 120)",
			"oklch(0.72 0.12 70)",
			"oklch(0.32 0.04 60)",
		],
		photos: [
			{ seed: 11, scene: "plot", caption: "October: the last of the beans", shape: "wide" },
			{ seed: 12, scene: "plot", caption: "January: frost on bare beds", shape: "square" },
			{ seed: 13, scene: "plot", caption: "March: first rows of broad beans", shape: "tall" },
			{
				seed: 14,
				scene: "plot",
				caption: "May: the neighbour's shed, in the background",
				shape: "square",
			},
			{ seed: 15, scene: "plot", caption: "July: everything at once", shape: "wide" },
			{ seed: 16, scene: "plot", caption: "September: fennel gone to seed", shape: "square" },
		],
	},
	{
		slug: "low-tide-walks",
		title: "Low tide, January",
		place: "The long beach, an hour's train away",
		when: "Four Sundays, January 2026",
		note: "I go to the sea every January to walk at the lowest tide of the month. The Tide Clock in the workshop was built to tell me when.",
		palette: [
			"oklch(0.88 0.03 230)",
			"oklch(0.74 0.05 80)",
			"oklch(0.55 0.06 220)",
			"oklch(0.3 0.03 240)",
		],
		photos: [
			{ seed: 21, scene: "shore", caption: "The sand bar, half past eight", shape: "wide" },
			{ seed: 22, scene: "shore", caption: "Ripples where the water was", shape: "square" },
			{ seed: 23, scene: "shore", caption: "The groynes, all the way out", shape: "tall" },
			{ seed: 24, scene: "shore", caption: "Flat light before the rain", shape: "wide" },
			{ seed: 25, scene: "shore", caption: "Turning back", shape: "square" },
		],
	},
	{
		slug: "kitchen-window",
		title: "From the kitchen window",
		place: "Over the sink, No. 9 Fennel Lane",
		when: "Most mornings, 2025 to 2026",
		note: "The view I wash up in front of. Rooftops, two chimneys, the top of the plane tree, and whatever the sky is doing about it.",
		palette: [
			"oklch(0.86 0.05 60)",
			"oklch(0.58 0.08 35)",
			"oklch(0.7 0.05 250)",
			"oklch(0.28 0.03 30)",
		],
		photos: [
			{ seed: 31, scene: "roofs", caption: "Seven o'clock, February", shape: "wide" },
			{
				seed: 32,
				scene: "still",
				caption: "The sill: basil, a jar, the good knife",
				shape: "square",
			},
			{ seed: 33, scene: "roofs", caption: "Snow on No. 11, once", shape: "tall" },
			{ seed: 34, scene: "roofs", caption: "The plane tree turning", shape: "square" },
			{ seed: 35, scene: "still", caption: "Steam on the glass", shape: "wide" },
			{ seed: 36, scene: "roofs", caption: "Long evening, June", shape: "square" },
		],
	},
];

/** One thing packed in an Attic box. */
export interface BoxItem {
	name: string;
	/** What sort of thing it is: a website, a zine, a program… */
	kind: string;
	year: string;
	note: string;
}

/** One box in the Attic. */
export interface AtticBox {
	slug: string;
	/** What is written on the box in marker. */
	label: string;
	years: string;
	/** The letter tucked in the top, on why these were put away. */
	letter: readonly string[];
	items: readonly BoxItem[];
}

/** Every box, oldest first, the way they are stacked under the eaves. */
export const BOXES: readonly AtticBox[] = [
	{
		slug: "2009-first-website",
		label: "First website & friends",
		years: "2008–2011",
		letter: [
			"My first website had a guestbook, a hit counter, a page of my favourite fonts and an animated envelope that meant email me. I was sixteen and I had never been prouder of anything.",
			"I keep it up here because the house downstairs is the same idea with better furniture. The guestbook on the porch is a direct descendant.",
		],
		items: [
			{
				name: "odile's corner",
				kind: "Website",
				year: "2009",
				note: "Purple on black. Eleven pages. Forty-two guestbook entries, thirty of them from my cousin.",
			},
			{
				name: "Fonts I Like",
				kind: "Page",
				year: "2009",
				note: "A list of fonts, each set in itself. Three were the same font.",
			},
			{
				name: "Webring badge",
				kind: "Image",
				year: "2010",
				note: "88 by 31 pixels of pure belonging.",
			},
			{
				name: "The Envelope",
				kind: "Animation",
				year: "2010",
				note: "Opened and closed forever. Nobody ever emailed.",
			},
		],
	},
	{
		slug: "2014-zines",
		label: "Zines (photocopied)",
		years: "2014–2016",
		letter: [
			"Before I bound books I folded zines: one sheet of A4, cut and folded into eight pages, photocopied at the library for two pence a side.",
			"They taught me imposition before I knew the word. Quire, in the workshop, is these zines grown up.",
		],
		items: [
			{
				name: "Bread for Beginners Who Are Also Me",
				kind: "Zine",
				year: "2014",
				note: "Eight pages, one recipe, wrong. Forty copies.",
			},
			{
				name: "Bus Routes I Have Loved",
				kind: "Zine",
				year: "2015",
				note: "A map, badly drawn, of the number 9.",
			},
			{
				name: "The Shed Issue",
				kind: "Zine",
				year: "2016",
				note: "Interviews with five people about their sheds. Three were my dad.",
			},
		],
	},
	{
		slug: "2019-unfinished",
		label: "Unfinished, with reasons",
		years: "2019–2025",
		letter: [
			"Projects I stopped, each with a note about why, so I don't start them again for the same wrong reason.",
			"Stopping is not failing. Most of these taught me what the finished things downstairs needed to be.",
		],
		items: [
			{
				name: "Marginalia",
				kind: "Browser extension",
				year: "2019",
				note: "Notes in the margins of any web page. Stopped: I never reread them. The garden replaced it.",
			},
			{
				name: "A novel, chapter three",
				kind: "Fiction",
				year: "2021",
				note: "About a lighthouse keeper's daughter. Stopped: I liked the lighthouse more than her.",
			},
			{
				name: "Sourdough tracker app",
				kind: "App",
				year: "2022",
				note: "Graphs of rise over time. Stopped: the back of an index card does it better.",
			},
			{
				name: "The old blog",
				kind: "Website",
				year: "2015–2025",
				note: "Ten years of posts in one stream. Retired when this house opened; the good posts moved into the study.",
			},
		],
	},
];
