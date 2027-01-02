/**
 * What Noor is learning now: each subject with how far along she is, what she practised this
 * week, what is next and what she is learning from. Kept on one page, since it changes weekly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One thing Noor is a beginner at. */
export interface Subject {
	slug: string;
	name: string;
	since: string;
	/** Where she is, in the subject's own terms ("Week 31", "A2"). */
	stage: string;
	/** A rough share of the way to where she wants to be, from 0 to 100. */
	progress: number;
	goal: string;
	thisWeek: string;
	next: string;
	sources: readonly string[];
	/** An honest note on what is hard. */
	hard: string;
}

/** When the learning page was last brought up to date. */
export const LEARNING_UPDATED = "2026-11-24";

/** Every subject, the one with the most hours first. */
export const SUBJECTS: readonly Subject[] = [
	{
		slug: "cello",
		name: "Cello",
		since: "2026-04-14",
		stage: "Week 31",
		progress: 22,
		goal: "Play the prelude my grandmother hummed, all the way through, for my sister.",
		thisWeek:
			"Long bows on open strings, ten minutes a day, with a drone. Fourth position is still a rumour.",
		next: "A first étude with shifts, and not looking at my left hand.",
		sources: ["Saturday lessons with a teacher in Kralingen", "A rented cello named Henk"],
		hard: "I can hear exactly how out of tune I am, which is a curse my teacher's other students do not have.",
	},
	{
		slug: "portuguese",
		name: "Portuguese",
		since: "2025-06-01",
		stage: "A2, nearly B1",
		progress: 41,
		goal: "Talk to the record-shop owner in Lisbon for ten minutes without switching to English.",
		thisWeek: "Transcribed verse three of 'Miradouro'. Two words I am still guessing.",
		next: "The subjunctive, which my tutor describes as 'a mood, not a tense', which does not help.",
		sources: [
			"An online tutor on Thursdays",
			"Leonor Prata's record, one verse a week",
			"Children's books from a Lisbon market",
		],
		hard: "European Portuguese swallows its vowels. I can read far more than I can hear.",
	},
	{
		slug: "bookbinding",
		name: "Bookbinding",
		since: "2026-01-10",
		stage: "Coptic stitch",
		progress: 35,
		goal: "Bind my own travel notebooks, with a pocket in the back for tickets.",
		thisWeek:
			"A notebook with exposed spine stitching and boards from a cereal box. The stitch tension is uneven.",
		next: "Proper bookcloth, and the envelope pocket.",
		sources: ["An evening class at the community centre", "A bone folder from my neighbour"],
		hard: "Patience with glue. I always open the press too early.",
	},
	{
		slug: "celestial-navigation",
		name: "Celestial navigation",
		since: "2026-08-20",
		stage: "Noon sights",
		progress: 12,
		goal: "Find my latitude from the deck of the Mykines ferry, next time, with a sextant.",
		thisWeek:
			"A noon sight from the beach at Hoek van Holland. I was eleven nautical miles off. Progress.",
		next: "Sight reduction for stars, which requires being awake at dusk with a clear sky. In this country.",
		sources: [
			"A secondhand plastic sextant",
			"A 1970s navigation handbook with someone's pencil notes",
		],
		hard: "The arithmetic is fine. Holding the horizon steady on a wobbly beach is not.",
	},
];
