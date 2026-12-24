/**
 * The wiki's interface in English. Its keys and the values each message reads are the reference every
 * other language is type-checked against.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The English messages. */
export const ENGLISH = {
	page: {
		contents: "Contents",
		languages: "Languages",
		untranslated: "This page is not available in {$language} yet.",
		updated: "Last updated {$date}",
	},
	infobox: { images: "Images" },
	spoiler: {
		label: "Spoiler",
		reveal: "Show spoiler",
		revealAll: "Show all spoilers",
		hideAll: "Hide all spoilers",
	},
	missing: {
		title: "Page not found",
		text: "This wiki has no page at this address.",
		elsewhere: "Read it in another language:",
		home: "Go to the home page",
	},
} as const;
