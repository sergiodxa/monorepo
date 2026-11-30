/**
 * The house's writing: the essays shelved in the Study by topic, and the notes growing in the
 * Garden by maturity. A garden note links to others inline as `[[slug|words]]`, which is how
 * the garden's map and every note's "linked from" list are worked out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The shelves in the Study, in the order they stand. */
export const TOPICS = {
	home: "On keeping a home",
	software: "Software",
	craft: "Craft and making",
	learning: "Learning",
} as const;

/** One shelf in the Study. */
export type Topic = keyof typeof TOPICS;

/** One essay on a Study shelf. */
export interface Essay {
	slug: string;
	title: string;
	/** The standfirst printed under the title. */
	dek: string;
	topic: Topic;
	date: string;
	minutes: number;
	/** The essay's paragraphs, in order; a paragraph starting `> ` is set as a pull quote. */
	body: readonly string[];
	/** Garden notes the essay grew out of. */
	notes: readonly string[];
}

/** Every essay, newest first. */
export const ESSAYS: readonly Essay[] = [
	{
		slug: "on-sewing-signatures",
		title: "What sewing signatures taught me about pagination",
		dek: "A book is a stack of folded sheets, and so, it turns out, is every list on the web I have ever built.",
		topic: "craft",
		date: "2026-11-19",
		minutes: 9,
		body: [
			"The first book I bound by hand fell apart in a week. I had cut a stack of loose pages, glued the spine, and pressed it under the dictionary overnight. It looked like a book. It opened like a brick, and on the third opening it shed a page like a dog sheds hair in spring.",
			"The second one I did properly. You take a large sheet, fold it in half, fold it again, and the result is a signature: eight pages that belong together because they are physically one piece of paper. You sew through the fold, signature to signature, and the book opens flat because nothing is glued where it bends.",
			"I have been building paginated lists on the web for twelve years and I did not understand pagination until I folded paper. A page of results is not a slice of a list. It is a unit that has to survive being handled on its own: someone will link to page four, bookmark it, come back in a month and expect it to still be page four.",
			"> A signature is eight pages that belong together because they are one piece of paper. A page of results should be one piece of something, too.",
			"So the questions changed. Instead of asking how many items fit, I ask what keeps a page whole. A cursor that names where the page starts survives new items arriving; an offset does not. A page that knows its neighbours by address can be sewn into the next one; a page that only knows its number cannot.",
			"None of this is new to anyone who builds feeds for a living. But I learned it with a needle and waxed linen thread, sitting at the kitchen table, and I think that is why it stuck.",
		],
		notes: ["signatures", "grain-direction"],
	},
	{
		slug: "software-that-waits",
		title: "Software that waits for you",
		dek: "The tools I keep using are the ones that are exactly where I left them, and never call me back.",
		topic: "software",
		date: "2026-09-30",
		minutes: 7,
		body: [
			"Every piece of software I have used for more than five years has one thing in common: it waits. My text editor, the spreadsheet that runs the street's seed swap, the tiny program that imposes PDFs for binding. None of them has ever sent me a notification.",
			"I used to think this was an accident of age. Old tools came from before engagement was a metric. But I now think it is a design choice I can make on purpose, and that it is the most generous one available to someone building a small tool for people they will never meet.",
			"Waiting software saves its state where you can see it, usually in a file. It opens to the last thing you were doing. It does not have opinions about how often you should come back. When you return after six months, it does not need to show you what's new, because nothing about how it works has moved.",
			"> When you return after six months, nothing about how it works has moved.",
			"The Seed Ledger is the best thing I have built by this measure. It is a single page with a form and a table, and in March, when twenty households suddenly need it, it is exactly where they left it last March. Nobody has needed help using it twice.",
		],
		notes: ["index-cards", "small-web"],
	},
	{
		slug: "the-house-as-an-index",
		title: "A house is an index you can walk through",
		dek: "Why this website has rooms instead of categories, and a kitchen instead of a tag called food.",
		topic: "home",
		date: "2026-06-02",
		minutes: 6,
		body: [
			"For ten years my website was a blog. Everything I made had to become a post to exist there, and so the recipes, the photographs and the half-finished notes lived in folders on my laptop, where nobody, including me, ever looked at them.",
			"A blog answers one question well: what did she publish most recently? It answers every other question badly. Where are the recipes? Which projects are finished? What does she think about bookbinding, as opposed to what did she think about it in March?",
			"A house answers those questions by where things are. You know the recipes are in the kitchen without being told. You know the attic holds what was put away, and that the garden is where things are still growing. Nobody needs a tag called food.",
			"> Nobody needs a tag called food. You know the recipes are in the kitchen.",
			"So each room here keeps its things the way that kind of thing wants to be kept. The study shelves essays by topic. The workshop sorts projects by how finished they are. The garden lets notes link to one another and grow up slowly. The logbook by the door records what changed, for anyone who visits often, but it is a record of the house, not the shape of it.",
		],
		notes: ["small-web", "index-cards"],
	},
	{
		slug: "the-second-loaf",
		title: "The second loaf is the real recipe",
		dek: "On writing down what you changed, which is the only part of a recipe worth keeping.",
		topic: "craft",
		date: "2026-04-18",
		minutes: 5,
		body: [
			"The first time you bake from a recipe, you are following someone else's kitchen. Their oven runs hot, their flour drinks less water, their Tuesday is warmer than yours. The loaf that comes out is a record of the distance between their house and yours.",
			"The second loaf is where the recipe becomes yours, because now you change one thing. Less water. Ten minutes longer in the tin. The real recipe is the margin note that says what you changed and why.",
			"Every card in my kitchen box has a column of these on the back, dated. Reading them is like reading a diary that only talks about bread. In January 2025 I apparently believed in a cold retard overnight; by June I had given up on it, with a note that just says 'no. too sour. Tuesday is not a sour day.'",
		],
		notes: ["levain-hydration"],
	},
	{
		slug: "learning-in-public-quietly",
		title: "Learning in public, quietly",
		dek: "A garden is a way to show your working without performing it.",
		topic: "learning",
		date: "2026-02-11",
		minutes: 6,
		body: [
			"I like the idea of learning in public, and I dislike almost every version of it I have seen. Too often it means announcing that you are learning something, which is a different activity and takes most of the time.",
			"The garden is my compromise. When I learn something, I write a note that is only as long as what I know. It goes in as a seedling. When I learn more, I tend it, and the date changes. If it survives a year of being useful, it becomes evergreen.",
			"Nobody is notified. The notes are there if you wander past, and the logbook by the front door says what has been tended lately, for the few people who visit often enough to care.",
			"> When I learn something, I write a note that is only as long as what I know.",
			"Portuguese is the current crop. Most of those notes are seedlings and some of them are wrong, which is the point: being wrong slowly and in writing is how I find out.",
		],
		notes: ["spaced-practice", "portuguese-verbs"],
	},
	{
		slug: "three-bugs-i-have-loved",
		title: "Three bugs I have loved",
		dek: "A date that was a day late, a loaf that was a degree too warm, and a page that printed backwards.",
		topic: "software",
		date: "2025-12-03",
		minutes: 8,
		body: [
			"Some bugs are just annoying. Some teach you how the thing actually works. These are three of the second kind, from three different parts of my life that turned out to share a lot.",
			"The first was in the Seed Ledger: every swap in the table appeared a day late, but only for households east of the river. The server was fine. The dates were stored as midnight in one timezone and shown in another, and the river happens to be roughly where my neighbours' devices disagree about whether daylight saving has started.",
			"The second was the Proofing Box, which held 27°C instead of 26°C, every time, for a week. The sensor was right. The shoebox lid was the problem: warm air pooled at the top, where I had taped the sensor, and the heat mat sat at the bottom where the dough was.",
			"The third was Quire printing a sixteen-page signature with every other page upside down. The imposition was correct; my printer's duplex flips on the short edge, not the long one. I added a setting called 'my printer is like this' and it is the most-used option in the program.",
		],
		notes: ["grain-direction"],
	},
];

/** The garden's growth stages, from first planted to settled. */
export const STAGES = {
	seedling: "Seedling",
	budding: "Budding",
	evergreen: "Evergreen",
} as const;

/** One growth stage of a garden note. */
export type Stage = keyof typeof STAGES;

/** One note in the Garden. */
export interface GardenNote {
	slug: string;
	title: string;
	stage: Stage;
	planted: string;
	tended: string;
	/** The note's paragraphs; `[[slug|words]]` links to another note. */
	body: readonly string[];
}

/** Every note, in the order the garden map plants them. */
export const NOTES: readonly GardenNote[] = [
	{
		slug: "index-cards",
		title: "Index cards beat notebooks for thinking",
		stage: "evergreen",
		planted: "2024-03-02",
		tended: "2026-09-12",
		body: [
			"A notebook decides the order of your thoughts for you: the order you had them in. Index cards let you shuffle. That is the whole argument, and it has survived three years of me trying to disprove it.",
			"A card holds one idea, so it can be moved next to any other. This garden is the same thing with links instead of a shoebox, and the [[spaced-practice|practice notes]] borrow the trick to decide what to review.",
			"The test for whether something deserves its own card is whether I would ever want to put it next to something else. The [[signatures|note on signatures]] started as a line on another card and moved out when I wanted it beside [[grain-direction|grain direction]].",
		],
	},
	{
		slug: "spaced-practice",
		title: "Spaced practice works for hands, not just memory",
		stage: "budding",
		planted: "2025-08-19",
		tended: "2026-10-30",
		body: [
			"Spaced repetition is usually sold for vocabulary. It works just as well for a physical skill: sew one kettle stitch a day for a week and your hands learn it better than in one afternoon of forty.",
			"I now keep two decks. One is [[portuguese-verbs|verbs]]. The other is a list of hand skills with the date I last practised each, kept on [[index-cards|index cards]] in a tin, and the one I've neglected longest is the one I do with my coffee.",
		],
	},
	{
		slug: "portuguese-verbs",
		title: "Portuguese verbs that change their stem",
		stage: "seedling",
		planted: "2026-10-21",
		tended: "2026-11-16",
		body: [
			"Some verbs change the vowel in their stem when the stress lands on it: dormir becomes eu durmo, but nós dormimos. I keep getting this wrong in the same direction, which at least means it is learnable.",
			"Current method: one card per verb, drilled with [[spaced-practice|spaced practice]], a sentence I would actually say on the back. Too early to know if it works.",
		],
	},
	{
		slug: "signatures",
		title: "A signature is a folded unit of pages",
		stage: "evergreen",
		planted: "2025-01-14",
		tended: "2026-08-12",
		body: [
			"One sheet, folded in half and half again, gives eight pages that belong together because they are one piece of paper. Sew through the folds and the book opens flat.",
			"The fold has to run with the [[grain-direction|grain]] of the paper or the spine fights you for the life of the book. Quire, in the workshop, works out which page goes where on the sheet so the folds come out in order.",
		],
	},
	{
		slug: "grain-direction",
		title: "Paper has a grain, and it wins",
		stage: "budding",
		planted: "2025-02-01",
		tended: "2026-07-03",
		body: [
			"Paper fibres line up as the sheet is made, and the paper bends, tears and swells more easily along them. Fold against the grain and the fold cracks; glue against it and the board warps.",
			"Test it by bending a sheet gently both ways: the softer bend runs with the grain. Every [[signatures|signature]] should fold parallel to it. I have a stack of warped notebooks that learned this before I did.",
		],
	},
	{
		slug: "levain-hydration",
		title: "Starter hydration is a dial, not a rule",
		stage: "budding",
		planted: "2025-06-09",
		tended: "2026-11-27",
		body: [
			"Recipes give a hydration like a law. It is a dial. A stiffer starter, around 60%, ferments slower and tastes milder; a looser one, around 100%, is quicker and sharper.",
			"My kitchen is cold from November, so I loosen the starter and keep the dough in the Proofing Box. I write each change on the back of the card, the way the [[index-cards|index card]] habit taught me.",
		],
	},
	{
		slug: "small-web",
		title: "The small web is a neighbourhood",
		stage: "seedling",
		planted: "2026-05-20",
		tended: "2026-11-03",
		body: [
			"The sites I visit most are kept by one person each, updated when they feel like it, and linked to each other by hand. It feels less like a network and more like a street: you know who lives where.",
			"A guestbook is a doorstep conversation. Links between notes, like the ones in this garden, are the paths between houses. I keep my [[index-cards|cards]] for myself, and the garden for the neighbours.",
		],
	},
];

/** A run of a garden note's paragraph: plain text, or a link to another note. */
export interface NoteRun {
	text: string;
	/** The note this run links to. */
	to?: string;
}

/**
 * Splits a garden paragraph into text and the links it makes, so a page can draw each link
 * as an anchor and the garden can count which notes point where.
 *
 * @example parseRuns("see [[signatures|this]]") // [{ text: "see " }, { text: "this", to: "signatures" }]
 */
export function parseRuns(paragraph: string): NoteRun[] {
	let runs: NoteRun[] = [];
	let rest = paragraph;
	let match = /\[\[([a-z0-9-]+)\|([^\]]+)\]\]/.exec(rest);
	while (match !== null) {
		if (match.index > 0) runs.push({ text: rest.slice(0, match.index) });
		runs.push({ text: match[2] ?? "", to: match[1] });
		rest = rest.slice(match.index + match[0].length);
		match = /\[\[([a-z0-9-]+)\|([^\]]+)\]\]/.exec(rest);
	}
	if (rest !== "") runs.push({ text: rest });
	return runs;
}

/** The notes one note links to, each once, in the order they first appear. */
export function linksFrom(note: GardenNote): GardenNote[] {
	let slugs = new Set(
		note.body.flatMap((paragraph) =>
			parseRuns(paragraph).flatMap((run) => (run.to === undefined ? [] : [run.to])),
		),
	);
	return NOTES.filter((other) => slugs.has(other.slug));
}

/** The notes that link to one note, in garden order. */
export function linksTo(note: GardenNote): GardenNote[] {
	return NOTES.filter((other) => linksFrom(other).some((target) => target.slug === note.slug));
}

/** Reads a paragraph as plain text, its link markup reduced to the linked words, for search. */
export function plainText(paragraph: string): string {
	return parseRuns(paragraph)
		.map((run) => run.text)
		.join("");
}
