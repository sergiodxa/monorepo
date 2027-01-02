/**
 * Noor's writing: a handful of essays, a list and a letter, kept as paragraphs. The drawer
 * mixes forms on purpose and filters by form, since a list and a letter read differently.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ObjectRef } from "./collections";

/** The forms a piece of writing takes. */
export type Form = "essay" | "list" | "letter";

/** What each form is called on its filter. */
export const FORMS: Record<Form, string> = { essay: "Essays", list: "Lists", letter: "Letters" };

/** One piece of writing. */
export interface Piece {
	slug: string;
	title: string;
	form: Form;
	written: string;
	added: string;
	/** The line under the title. */
	dek: string;
	/** Paragraphs; in a list, each is one item. */
	body: readonly string[];
	related?: readonly ObjectRef[];
}

/** Every piece, newest first. */
export const PIECES: readonly Piece[] = [
	{
		slug: "a-list-of-sounds-from-the-harbour",
		title: "A list of sounds from the harbour",
		form: "list",
		written: "2026-01-12",
		added: "2026-01-12",
		dek: "Heard on the walk to work, December to February, in roughly the order they happen.",
		body: [
			"The water taxi's diesel, idling a little under F, as if it would rather be asleep.",
			"Rope creaking against a bollard. Two notes, a fourth apart, over and over.",
			"A crane's warning bell, which is a recording of a bell, which you can tell because it never varies.",
			"Gulls, obviously. One in particular who sounds like a hinge.",
			"Halyards slapping on the masts at the marina, a xylophone nobody tuned.",
			"A barge skipper's radio playing the same Dutch pop station every morning.",
			"The cormorant on post six, who makes no sound at all, which is its own kind of sound.",
			"My own footsteps on the iron bridge: hollow for twelve steps, then solid.",
		],
		related: [
			{
				collection: "photographs",
				slug: "harbour-mornings",
				because: "The pictures from the same walks.",
			},
		],
	},
	{
		slug: "letter-to-the-next-owner-of-my-bike",
		title: "Letter to the next owner of my bike",
		form: "letter",
		written: "2022-11-03",
		added: "2022-11-03",
		dek: "Written the day after it was stolen. Never sent, because there is nowhere to send it.",
		body: [
			"Dear new owner,",
			"The back brake works if you squeeze it twice. The bell is a little flat; I meant to fix it and never did, which, given my job, is embarrassing. The left pedal clicks on the downstroke. You will stop hearing it after a week.",
			"It likes the long way round the park, along the water. It does not like cobbles, and it will tell you.",
			"Please oil the chain in March. I always did it on the first Sunday of March, and I think it got used to that.",
			"I kept the key. You don't need it: you cut the lock. But I wanted you to know someone did.",
			"Ride it well. — N.",
		],
		related: [{ collection: "keys", slug: "the-bicycle-key-blue", because: "The key I kept." }],
	},
	{
		slug: "why-i-keep-keys",
		title: "Why I keep keys",
		form: "essay",
		written: "2021-05-30",
		added: "2021-05-30",
		dek: "On a drawer of things that open nothing, and why it is the most important drawer in the cabinet.",
		body: [
			"People assume I collect locks, too. I don't. A lock is a mechanism, a puzzle with an answer. A key without its lock is a question that will never be answered, and I find that much more interesting.",
			"The first one was the fallboard key from a piano in Delfshaven. I found it behind the action, and the piano's owner shrugged and told me to keep it. On the tram home I realised I had been holding it the whole way, rubbing the bow with my thumb, wondering who locked that piano and why.",
			"Every key in the drawer has a label with what I think it opened, and every one of those labels is a guess. That is the honest part of the collection. A museum would write 'function unknown'. I would rather write a story and mark it as one.",
			"My grandmother kept the key to a bureau for fifty years after the bureau was sold. I used to think that was sentimental. Now I think it was the opposite: a very practical way of keeping a door open in your head.",
			"So the drawer stays unlocked. If you come round, you can hold any of them except one.",
		],
		related: [
			{
				collection: "keys",
				slug: "the-fallboard-key",
				because: "The first key, and the one this essay starts with.",
			},
			{ collection: "keys", slug: "grandmothers-bureau-key", because: "The one you cannot hold." },
		],
	},
	{
		slug: "on-tuning-a-piano-nobody-plays",
		title: "On tuning a piano nobody plays",
		form: "essay",
		written: "2020-02-09",
		added: "2020-02-09",
		dek: "Once a year I tune an upright in a house where no one has played it for a decade. I keep going back.",
		body: [
			"The house belongs to a widower in his eighties. The piano was his wife's. Nobody has played it since she died, and every November he calls me to tune it.",
			"The first year I told him, gently, that a piano that is not played does not need tuning. He said, 'It does if someone might.' I have not raised it since.",
			"A piano drifts flat over a year: the strings stretch, the soundboard settles, the house heats and cools. Tuning it is a conversation with everything that happened in the room since last time. This one drifts very little. The room is quiet and the heating is low.",
			"I leave the A above middle C a hair flat. It was flat when I first came, and he said it sounded like her. So I tune the whole piano to it, a little under concert pitch, every year.",
			"Afterwards he makes coffee, and I play one thing, badly, because someone might.",
		],
		related: [
			{
				collection: "records",
				slug: "low-ceilings",
				because: "The record with the flat A I love.",
			},
			{ collection: "films", slug: "the-long-hum", because: "Seen the week I wrote this." },
		],
	},
];
