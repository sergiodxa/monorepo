/**
 * What the profanity comparison times: a thousand comments checked and masked by each library, all
 * of them looking for the same words. The comments hold only spellings every library answers the
 * same way, so each row times equal work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BenchCase, Suite } from "@sdxc/bench";

import { CensorType, profaneWords, Profanity } from "@2toad/profanity";
import { defineCase } from "@sdxc/bench";
import { Filter } from "bad-words";
import leoProfanity from "leo-profanity";
import {
	asteriskCensorStrategy,
	englishRecommendedBlacklistMatcherTransformers,
	keepStartCensorStrategy,
	parseRawPattern,
	RegExpMatcher,
	TextCensor,
} from "obscenity";

import { ENGLISH } from "../src/en.js";
import { createProfanityFilter } from "../src/index.js";

/** Comments in one call. */
const COMMENTS = 1_000;

/** The list's single words: two of the libraries look at one word at a time. */
const WORDS = [...ENGLISH.swears!, ...ENGLISH.abuse!].filter((word) => !word.includes(" "));

/** What the clean part of a comment is built from. */
const SENTENCES = [
	"I loved this chapter, the last scene was so good.",
	"Wait, so he knew the whole time and never told her.",
	"The pacing here is perfect, I read it twice in one night.",
	"I did not expect that ending at all.",
	"Please update soon, I need to know what happens next.",
	"As someone who has read the books many times, this feels right.",
	"She deserved better than that, and I hope he says sorry.",
	"That duel was the best thing you have written so far.",
];

/** What one comment in ten also says. */
const RUDE = [
	"Oh. Shit.",
	"This is fucking great.",
	"What a bitch, honestly.",
	"That is bullshit, he saw it.",
	"He is such an asshole, I hate him.",
];

/** Readers' comments of one to four sentences, a tenth of them with a listed word. */
function comments(): Array<string> {
	let list = Array.from({ length: COMMENTS }, (_, index) => {
		let sentences = Array.from(
			{ length: 1 + (index % 4) },
			(_, at) => SENTENCES[(index * 3 + at * 5) % SENTENCES.length]!,
		);
		if (index % 10 === 7) sentences.splice(index % 3, 0, RUDE[((index / 10) % RUDE.length) | 0]!);
		return sentences.join(" ");
	});
	return JSON.parse(JSON.stringify(list)) as Array<string>;
}

/** This package's filter over the shared words. */
const FILTER = createProfanityFilter({ lists: [{ swears: WORDS }] });

/** Obscenity's matcher over whole words, with the transformers it recommends for English. */
const OBSCENITY = new RegExpMatcher({
	blacklistedTerms: WORDS.map((word, id) => ({ id, pattern: parseRawPattern(`|${word}|`) })),
	blacklistMatcherTransformers: englishRecommendedBlacklistMatcherTransformers,
});

/** Obscenity's censor, writing the first letter and asterisks. */
const OBSCENITY_CENSOR = new TextCensor().setStrategy(
	keepStartCensorStrategy(asteriskCensorStrategy()),
);

/** bad-words without its own list. */
const BAD_WORDS = new Filter({ emptyList: true });
BAD_WORDS.addWords(...WORDS);

/** `@2toad/profanity` without its own list, which it otherwise merges with the added words. */
const TOAD = new Profanity({ wholeWord: true });
TOAD.removeWords(profaneWords.get("en") ?? []);
TOAD.addWords(WORDS);

/** leo-profanity, one shared object, without its own list. */
leoProfanity.clearList();
leoProfanity.add(WORDS);

/** Checking whether each comment holds a listed word. */
const CHECK_CASE: BenchCase = defineCase({
	name: "check 1,000 comments",
	input: comments,
	libraries: [
		{ name: "@sdxc/profanity", run: (list) => list.map((text) => FILTER.find(text).length > 0) },
		{
			name: "obscenity",
			package: "obscenity",
			run: (list) => list.map((text) => OBSCENITY.hasMatch(text)),
		},
		{
			name: "bad-words",
			package: "bad-words",
			run: (list) => list.map((text) => BAD_WORDS.isProfane(text)),
		},
		{
			name: "@2toad/profanity",
			package: "@2toad/profanity",
			run: (list) => list.map((text) => TOAD.exists(text)),
		},
		{
			name: "leo-profanity",
			package: "leo-profanity",
			run: (list) => list.map((text) => leoProfanity.check(text)),
		},
	],
});

/** Masking each comment for display. */
const MASK_CASE: BenchCase = defineCase({
	name: "mask 1,000 comments",
	input: comments,
	libraries: [
		{ name: "@sdxc/profanity", run: (list) => list.map((text) => FILTER.mask(text)) },
		{
			name: "obscenity",
			package: "obscenity",
			run: (list) =>
				list.map((text) => OBSCENITY_CENSOR.applyTo(text, OBSCENITY.getAllMatches(text, true))),
		},
		{
			name: "bad-words",
			package: "bad-words",
			run: (list) => list.map((text) => BAD_WORDS.clean(text)),
		},
		{
			name: "@2toad/profanity",
			package: "@2toad/profanity",
			run: (list) => list.map((text) => TOAD.censor(text, CensorType.Word)),
		},
		{
			name: "leo-profanity",
			package: "leo-profanity",
			run: (list) => list.map((text) => leoProfanity.clean(text, "*", 1)),
		},
	],
});

/** Every mask in one form: each library writes a hidden word its own way. */
function neutral(output: unknown): string {
	return JSON.stringify(output)
		.replaceAll("@#$%&!", "*")
		.replace(/\w?\*+/g, "*");
}

/** Every library must flag the same comments and hide the same words. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [CHECK_CASE, MASK_CASE],
	verify: (output, reference) => (neutral(output) === neutral(reference) ? undefined : "differs"),
};
