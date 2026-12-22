/**
 * Client island: the dashboard's return from an owner's first checkout. It waits for the
 * subscription to be recorded, brings the page up to date, and throws confetti over the page
 * once the server says the subscription is confirmed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { confetti } from "@sdxc/confetti";
import { whileLive } from "@sdxc/ui/mixins";
import { clientEntry, updateUrl } from "remix/component";
import * as s from "remix/data-schema";

import { CONFETTI_COLORS } from "./confetti-colors";
import { poll } from "./poll";

/** The subscription-status route's answer. */
const SubscriptionStatusSchema = s.object({ active: s.boolean() });

/** Props must be a `type` (not `interface`) to satisfy `SerializableProps`. */
type SubscriptionStartProps = {
	/** `waiting` until the subscription is recorded, then `confirmed` for the one page that celebrates. */
	phase: "waiting" | "confirmed";
	/** Absolute path of the team's subscription-status route. */
	statusUrl: string;
	/** This page's address without the checkout's mark, shown once the moment is celebrated. */
	pageUrl: string;
};

/**
 * Follows one phase at a time. The server alone turns `waiting` into `confirmed`, when the page
 * reloads in place, so the celebration is decided and spent in a single request.
 */
export const SubscriptionStart = clientEntry(
	import.meta.url,
	function SubscriptionStart(handle: Handle<SubscriptionStartProps>) {
		let current: SubscriptionStartProps | undefined;

		/** Reloads the whole page once the subscription is recorded; a failed reload stays quiet. */
		async function awaitSubscription(statusUrl: string, signal: AbortSignal): Promise<void> {
			let recorded = await poll(
				statusUrl,
				SubscriptionStatusSchema,
				(answer) => answer.active,
				signal,
			);
			if (!recorded || signal.aborted) return;
			await handle.frames.top.reload({ src: location.href }).catch(() => undefined);
		}

		let follow = whileLive(handle, (props: SubscriptionStartProps, signal: AbortSignal) => {
			if (props.phase === "waiting") return void awaitSubscription(props.statusUrl, signal);
			void confetti({ colors: CONFETTI_COLORS, signal });
			void updateUrl(props.pageUrl, { signal });
		});

		return () => {
			let { phase, statusUrl } = handle.props;
			if (current?.phase !== phase || current.statusUrl !== statusUrl) {
				current = { ...handle.props };
			}
			follow(current);

			return <span hidden />;
		};
	},
);

export default SubscriptionStart;
