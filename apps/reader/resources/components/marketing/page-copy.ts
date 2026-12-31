/**
 * Where each family of public pages keeps its copy: given a page's slug, the full key of any
 * message written for it, checked against the dictionary so a page cannot ask for a missing one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppMessages, MessageAt, MessageKey } from "@sdxc/i18n";

import type { FeatureSlug, ComparisonSlug, UseCaseSlug } from "~/config/marketing";

import { FEATURE_KEYS } from "~/config/marketing";

/** The keys of one feature's page. */
export function featureCopy(slug: FeatureSlug) {
	let key = FEATURE_KEYS[slug];
	return <Path extends MessageKey<MessageAt<AppMessages, `landing.features.pages.${typeof key}`>>>(
		path: Path,
	) => `landing.features.pages.${key}.${path}` as const;
}

/** The keys of one way of reading's page. */
export function useCaseCopy(slug: UseCaseSlug) {
	return <Path extends MessageKey<MessageAt<AppMessages, `landing.useCases.pages.${typeof slug}`>>>(
		path: Path,
	) => `landing.useCases.pages.${slug}.${path}` as const;
}

/** The keys of the page comparing the app with one other reader. */
export function comparisonCopy(slug: ComparisonSlug) {
	return <Path extends MessageKey<MessageAt<AppMessages, `landing.compare.pages.${typeof slug}`>>>(
		path: Path,
	) => `landing.compare.pages.${slug}.${path}` as const;
}
