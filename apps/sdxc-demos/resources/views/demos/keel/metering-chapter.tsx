/**
 * The first numbered chapter of Keel's page: sending an event, with the call written out in each
 * language an engineer may ship.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { HeadingScope } from "@sdxc/ui";
import { CheckList, CheckRow, CodeStage, LandingHeader, Rails, Split } from "@sdxc/ui/landing";

import { TRACK_USAGE_TS } from "~/resources/views/demos/keel/track-usage";
import { renderNearView } from "~/resources/views/demos/near-view";

/** The same event from a Python worker. */
const TRACK_USAGE_PY = `from keel import Keel

keel = Keel(os.environ["KEEL_SECRET"])

keel.events.send(
    customer="cus_orbitkit",
    meter="api_requests",
    value=1,
    idempotency_key=request.id,
)`;

/** The same event over plain HTTP, for any other runtime. */
const TRACK_USAGE_SH = `curl https://api.keel.dev/v1/events \\
  -H "Authorization: Bearer $KEEL_SECRET" \\
  -H "Idempotency-Key: req_8f2c41" \\
  -d customer=cus_orbitkit \\
  -d meter=api_requests \\
  -d value=1`;

/**
 * Chapter 01, metering: the claim and its guarantees beside the one call that sends an
 * event, in three languages, since the integration is the first thing an engineer asks about.
 *
 * @returns The render function producing the chapter.
 */
export function MeteringChapter() {
	return () => (
		<Rails id="product" ruled marks="corners" mix={[renderNearView(645, 900)]}>
			<HeadingScope level={2}>
				<Split>
					<Split.Copy>
						<LandingHeader mix={[raw({ "--ui-landing-header-end": "2rem" })]}>
							<LandingHeader.Eyebrow>01 / Metering</LandingHeader.Eyebrow>
							<LandingHeader.Title>Send events, Keel does the math</LandingHeader.Title>
							<LandingHeader.Description>
								One call per event, from any language. Keel{" "}
								<strong>deduplicates, aggregates and keeps every event</strong> for seven years, so
								each invoice line traces back to the requests behind it.
							</LandingHeader.Description>
						</LandingHeader>
						<CheckList>
							<CheckRow>Idempotency keys drop retried events</CheckRow>
							<CheckRow>Count, sum, max or unique per meter</CheckRow>
							<CheckRow>Backfill a month without double billing</CheckRow>
						</CheckList>
					</Split.Copy>
					<Split.Media>
						<CodeStage variant="code" lineNumbers name="keel-track-usage">
							<CodeStage.Header>
								<CodeStage.Tabs>
									<CodeStage.Tab value="node" defaultChecked>
										node.ts
									</CodeStage.Tab>
									<CodeStage.Tab value="python">worker.py</CodeStage.Tab>
									<CodeStage.Tab value="curl">curl.sh</CodeStage.Tab>
								</CodeStage.Tabs>
							</CodeStage.Header>
							<CodeStage.Panels>
								<CodeStage.Panel value="node" language="ts">
									{TRACK_USAGE_TS}
								</CodeStage.Panel>
								<CodeStage.Panel value="python" language="py">
									{TRACK_USAGE_PY}
								</CodeStage.Panel>
								<CodeStage.Panel value="curl" language="sh">
									{TRACK_USAGE_SH}
								</CodeStage.Panel>
							</CodeStage.Panels>
						</CodeStage>
					</Split.Media>
				</Split>
			</HeadingScope>
		</Rails>
	);
}
