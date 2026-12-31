/**
 * Four numbers under the hero, each read from the code that enforces it: the Free plan's feeds
 * and posts, how soon the busiest feed is checked, and the history a follow walks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { LandingSection, StatStrip } from "@sdxc/ui/landing";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { TIER_LIMITS } from "~/app/services/entitlement";
import { HISTORY_ENTRY_LIMIT, POLL_FLOOR_MS } from "~/database/feed-schema";
import { formatInterval } from "~/resources/components/marketing/scenes";

export namespace Figures {
	export interface Props {
		t: LandingTranslate;
		locale: string;
	}
}

/** Renders the strip, every number formatted for the reader's language. */
export default function Figures(handle: Handle<Figures.Props>) {
	return () => {
		let { locale, t } = handle.props;
		let count = (value: number) => value.toLocaleString(locale);

		/**
		 * Every figure is read from the code that enforces it: the Free plan's feed and post
		 * caps, the busiest feed's fetch interval, and the history a new follow walks.
		 */
		let figures = [
			{ value: count(TIER_LIMITS.free.feeds), label: t("landing.figures.feeds") },
			{ value: count(TIER_LIMITS.free.posts), label: t("landing.figures.posts") },
			{ value: formatInterval(POLL_FLOOR_MS), label: t("landing.figures.interval") },
			{ value: count(HISTORY_ENTRY_LIMIT), label: t("landing.figures.history") },
		];

		return (
			<LandingSection spacing="compact" ruled mix={[viewReveal()]}>
				<StatStrip size="display" variant="gap" align="center">
					{figures.map((item) => (
						<StatStrip.Item key={item.label}>
							<StatStrip.Figure>{item.value}</StatStrip.Figure>
							<StatStrip.Label>{item.label}</StatStrip.Label>
						</StatStrip.Item>
					))}
				</StatStrip>
			</LandingSection>
		);
	};
}
