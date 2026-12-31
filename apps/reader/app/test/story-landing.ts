/**
 * The questions each public page answers, read from the app's own copy so a story shows the words a
 * visitor reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ComparisonSlug, FeatureSlug, UseCaseSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import {
	comparisonCopy,
	featureCopy,
	useCaseCopy,
} from "~/resources/components/marketing/page-copy";

/** The questions on the home page. */
export function homeFaqs(t: LandingTranslate) {
	return (["anyFeed", "free", "over", "apps", "move", "privacy"] as const).map((key) => ({
		key,
		question: t(`landing.faq.${key}.q`),
		answer: t(`landing.faq.${key}.a`),
	}));
}

/** The questions on one feature's page. */
export function featureFaqs(t: LandingTranslate, slug: FeatureSlug) {
	let page = featureCopy(slug);
	return (["one", "two", "three"] as const).map((key) => ({
		key,
		question: t(page(`faq.${key}.q`)),
		answer: t(page(`faq.${key}.a`)),
	}));
}

/** The questions on the page of one way of reading. */
export function useCaseFaqs(t: LandingTranslate, slug: UseCaseSlug) {
	let page = useCaseCopy(slug);
	return (["one", "two"] as const).map((key) => ({
		key,
		question: t(page(`faq.${key}.q`)),
		answer: t(page(`faq.${key}.a`)),
	}));
}

/** The questions on the page comparing the app with one other reader. */
export function comparisonFaqs(t: LandingTranslate, slug: ComparisonSlug) {
	let page = comparisonCopy(slug);
	return (["one", "two"] as const).map((key) => ({
		key,
		question: t(page(`faq.${key}.q`)),
		answer: t(page(`faq.${key}.a`)),
	}));
}
