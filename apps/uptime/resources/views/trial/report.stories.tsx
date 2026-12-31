/**
 * Stories for the free week's report: before its first check, two days in, with outages,
 * finished, and after it can no longer be kept.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_LOCALE, STORY_NOW, minutesAgo } from "~/app/test/stories";
import { STORY_T, MarketingPage, trialWatch, trialResults } from "~/app/test/stories-public";
import TrialReportView from "~/resources/views/trial/report";

/** A week that ended an hour ago. */
const WEEK = { created_at: minutesAgo(7 * 1440 + 60), expires_at: minutesAgo(60) };

export default {
	"No checks yet": () => (
		<MarketingPage>
			<TrialReportView
				watch={trialWatch({
					checks_run: 0,
					checks_ok: 0,
					last_status: null,
					max_response_time_ms: 0,
					created_at: minutesAgo(5),
				})}
				results={[]}
				now={STORY_NOW}
				t={STORY_T}
				locale={STORY_LOCALE}
			/>
		</MarketingPage>
	),
	"Two days, no problems": () => (
		<MarketingPage>
			<TrialReportView
				watch={trialWatch()}
				results={trialResults(48).reverse()}
				now={STORY_NOW}
				t={STORY_T}
				locale={STORY_LOCALE}
			/>
		</MarketingPage>
	),
	Outages: () => (
		<MarketingPage>
			<TrialReportView
				watch={trialWatch({ checks_ok: 43, last_status: "down" })}
				results={trialResults(48, [0, 1, 20, 21, 22]).reverse()}
				now={STORY_NOW}
				t={STORY_T}
				locale={STORY_LOCALE}
			/>
		</MarketingPage>
	),
	Finished: () => (
		<MarketingPage>
			<TrialReportView
				watch={trialWatch({ ...WEEK, checks_run: 168, checks_ok: 166 })}
				results={trialResults(168, [90, 91]).reverse()}
				now={STORY_NOW}
				t={STORY_T}
				locale={STORY_LOCALE}
			/>
		</MarketingPage>
	),
	"Too late to keep": () => (
		<MarketingPage>
			<TrialReportView
				watch={trialWatch({
					...WEEK,
					checks_run: 168,
					checks_ok: 168,
					converts_until: minutesAgo(60),
				})}
				results={trialResults(168).reverse()}
				now={STORY_NOW}
				t={STORY_T}
				locale={STORY_LOCALE}
			/>
		</MarketingPage>
	),
	"Already a monitor": () => (
		<MarketingPage>
			<TrialReportView
				watch={trialWatch({
					...WEEK,
					checks_run: 168,
					checks_ok: 168,
					converted_monitor_id: "monitor_shop",
					converted_at: minutesAgo(30),
				})}
				results={trialResults(168).reverse()}
				now={STORY_NOW}
				t={STORY_T}
				locale={STORY_LOCALE}
			/>
		</MarketingPage>
	),
} satisfies Stories;
