/**
 * Tests that a refused form marks the select or the text area it complains about, not only the
 * words under it: the red border and the link from the control to its error both come from there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import { refused, STORY_INTL } from "~/app/test/stories";
import CronJobForm, { NEW_CRON_JOB_VALUES } from "~/resources/views/cron-jobs/form";
import DnsMonitorFormFields from "~/resources/views/dns-monitors/form";
import FlowMonitorFormFields from "~/resources/views/flow-monitors/form";

/** The opening tag of the control named `name`. */
function control(html: string, name: string): string {
	return new RegExp(`<(?:select|textarea)[^>]*name="${name}"[^>]*>`).exec(html)?.[0] ?? "";
}

/** The error the control names, which the page has to hold. */
function errorOf(html: string, name: string): string | undefined {
	let id = /aria-describedby="([^"]+)"/.exec(control(html, name))?.[1];
	return id === undefined ? undefined : new RegExp(`id="${id}"[^>]*>([^<]*)<`).exec(html)?.[1];
}

describe("a refused form", () => {
	test("marks the timezone of a cron job", async () => {
		let html = await renderToString(
			<CronJobForm
				action="/save"
				values={NEW_CRON_JOB_VALUES}
				submission={refused({ timezone: "Mars" }, { timezone: "Choose one" })}
				page="createCronJob"
				intl={STORY_INTL}
				footer={null}
			/>,
		);

		expect(control(html, "timezone")).toContain('aria-invalid="true"');
		expect(errorOf(html, "timezone")).toBe("Choose one");
	});

	test("marks the interval of a DNS monitor", async () => {
		let html = await renderToString(
			<DnsMonitorFormFields
				page="editDnsMonitor"
				intl={STORY_INTL}
				submission={refused({ interval_seconds: "1" }, { interval_seconds: "Choose one" })}
			/>,
		);

		expect(control(html, "interval_seconds")).toContain('aria-invalid="true"');
		expect(errorOf(html, "interval_seconds")).toBe("Choose one");
	});

	test("marks the source and the interval of a flow monitor", async () => {
		let html = await renderToString(
			<FlowMonitorFormFields
				page="createFlowMonitor"
				intl={STORY_INTL}
				values={{ name: "", source: "", interval_seconds: 300, is_enabled: true }}
				verifiedDomains={[]}
				showEnabled={false}
				submission={refused(
					{ source: "", interval_seconds: "1" },
					{ source: "Write the flow", interval_seconds: "Choose one" },
				)}
			/>,
		);

		expect(control(html, "source")).toContain('aria-invalid="true"');
		expect(errorOf(html, "source")).toBe("Write the flow");
		expect(control(html, "interval_seconds")).toContain('aria-invalid="true"');
	});
});
