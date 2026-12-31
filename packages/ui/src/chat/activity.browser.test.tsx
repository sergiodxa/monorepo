/**
 * Holds the activity disclosure to its contract in a real browser: the summary says what was
 * done until the reply around it is busy, a step with output opens onto it, and during a
 * replay the step being worked on shows moving dots and holds for its duration.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { describe, expect, onTestFinished, test, vi } from "vitest";

import { facing, rightToLeft } from "../test/direction.js";

import { Activity } from "./activity.js";
import { STREAM_HIDDEN_ATTRIBUTE, revealStream } from "./mixins/reveal-stream.js";
import { streamTarget } from "./mixins/stream-target.js";

import "../reset.css";
import "../theme.css";

/** Mounts an activity with three steps, the second holding the replay `pause` milliseconds. */
function mount(options: { busy?: boolean; pause?: number } = {}) {
	let mounted = render(
		<div id="reply" aria-busy={options.busy ? "true" : undefined} mix={[streamTarget()]}>
			<Activity open>
				<Activity.Summary>
					<Activity.Busy>Thinking</Activity.Busy>
					<Activity.Done>Thought for 8s</Activity.Done>
				</Activity.Summary>
				<Activity.Steps>
					<Activity.Step>
						<Activity.StepIcon>
							<svg data-icon />
						</Activity.StepIcon>
						Read the draft
					</Activity.Step>
					<Activity.Step duration={options.pause}>
						<Activity.StepDetails>
							<Activity.StepSummary>
								<Activity.StepIcon>
									<svg data-icon />
								</Activity.StepIcon>
								Ran the tests
							</Activity.StepSummary>
							<pre>1 failed</pre>
						</Activity.StepDetails>
					</Activity.Step>
					<Activity.Step>Wrote the fix</Activity.Step>
				</Activity.Steps>
			</Activity>
			<p>The answer.</p>
		</div>,
	);
	onTestFinished(mounted.cleanup);
	return mounted.container.querySelector<HTMLElement>("#reply")!;
}

/** Whether an element is laid out. */
function shown(element: Element | null): boolean {
	return element !== null && getComputedStyle(element).display !== "none";
}

describe("Activity", () => {
	test("says what was done, or the busy label while the reply is busy", () => {
		let settled = mount();
		expect(shown(settled.querySelector("[data-activity-label=done]"))).toBe(true);
		expect(shown(settled.querySelector("[data-activity-label=busy]"))).toBe(false);

		let busy = mount({ busy: true });
		expect(shown(busy.querySelector("[data-activity-label=done]"))).toBe(false);
		expect(shown(busy.querySelector("[data-activity-label=busy]"))).toBe(true);
	});

	test("a step with output is a disclosure that opens onto it", () => {
		let reply = mount();
		let detail = reply.querySelector<HTMLDetailsElement>("[data-slot=activity-step] details")!;

		expect(detail.open).toBe(false);
		detail.querySelector("summary")!.click();
		expect(detail.open).toBe(true);
		expect(shown(detail.querySelector("pre"))).toBe(true);
	});

	test("a running step shows moving dots in place of its icon", () => {
		let mounted = render(
			<Activity open>
				<Activity.Summary>Working</Activity.Summary>
				<Activity.Steps>
					<Activity.Step running>
						<Activity.StepIcon>
							<svg data-icon />
						</Activity.StepIcon>
						Running a command
					</Activity.Step>
				</Activity.Steps>
			</Activity>,
		);
		onTestFinished(mounted.cleanup);

		expect(shown(mounted.container.querySelector("[data-activity-dots]"))).toBe(true);
		expect(shown(mounted.container.querySelector("[data-slot=activity-step-icon]"))).toBe(false);
	});

	test("a step that opens onto output shows its dots on the summary line alone", () => {
		let mounted = render(
			<Activity.Steps>
				<Activity.Step running>
					<Activity.StepDetails>
						<Activity.StepSummary>Ran the tests</Activity.StepSummary>
						<pre>1 failed</pre>
					</Activity.StepDetails>
				</Activity.Step>
			</Activity.Steps>,
		);
		onTestFinished(mounted.cleanup);

		let dots = [...mounted.container.querySelectorAll("[data-activity-dots]")].filter(shown);
		expect(dots).toHaveLength(1);
		expect(dots[0]!.closest("summary")).not.toBeNull();
	});

	test("a settled step shows its icon and no dots, and a step without an icon draws none", () => {
		let mounted = render(
			<Activity.Steps>
				<Activity.Step>
					<Activity.StepIcon>
						<svg data-icon />
					</Activity.StepIcon>
					Read the draft
				</Activity.Step>
				<Activity.Step>Wrote the fix</Activity.Step>
			</Activity.Steps>,
		);
		onTestFinished(mounted.cleanup);

		let [first, second] = mounted.container.querySelectorAll("[data-slot=activity-step]");
		expect(shown(first!.querySelector("[data-slot=activity-step-icon]"))).toBe(true);
		expect(shown(first!.querySelector("[data-activity-dots]"))).toBe(false);
		expect(second!.querySelector("[data-slot=activity-step-icon]")).toBeNull();
	});

	test("a summary without a busy label says the same thing throughout", () => {
		let mounted = render(
			<div aria-busy="true">
				<Activity>
					<Activity.Summary>Working</Activity.Summary>
				</Activity>
			</div>,
		);
		onTestFinished(mounted.cleanup);

		expect(mounted.container.querySelector("summary")!.textContent).toBe("Working");
		expect(mounted.container.querySelector("[data-activity-label]")).toBeNull();
	});

	test("a replay dwells on a step for its duration, with the dots on it", async () => {
		let reply = mount({ pause: 400 });
		let [, second, third] = reply.querySelectorAll<HTMLElement>("[data-slot=activity-step]");
		revealStream(reply, { interval: 5 });

		await vi.waitFor(() => expect(second!.hasAttribute(STREAM_HIDDEN_ATTRIBUTE)).toBe(false));
		await vi.waitFor(() => expect(second!.textContent).toContain("Ran the tests"));
		expect(shown(second!.querySelector("summary > [data-activity-dots]"))).toBe(true);
		await new Promise((resolve) => setTimeout(resolve, 150));
		expect(third!.hasAttribute(STREAM_HIDDEN_ATTRIBUTE)).toBe(true);

		await vi.waitFor(() => expect(third!.hasAttribute(STREAM_HIDDEN_ATTRIBUTE)).toBe(false), {
			timeout: 2000,
		});
	});

	test("the summary never types itself out during a replay", () => {
		let reply = mount();
		revealStream(reply, { interval: 1000 });
		expect(reply.querySelector("[data-activity-label=done]")?.textContent).toBe("Thought for 8s");
	});

	test("folds the thinking once the answer starts, and says it is done", async () => {
		let reply = mount({ pause: 300 });
		let activity = reply.querySelector<HTMLDetailsElement>("[data-slot=activity]")!;
		let answer = reply.querySelector<HTMLElement>(":scope > p")!;
		answer.textContent = Array.from({ length: 200 }, (_, word) => `word${word}`).join(" ");
		revealStream(reply, { interval: 5 });

		await vi.waitFor(() => expect(reply.textContent).toContain("Ran the tests"));
		expect(activity.open).toBe(true);
		expect(answer.hasAttribute(STREAM_HIDDEN_ATTRIBUTE)).toBe(true);

		await vi.waitFor(() => expect(answer.hasAttribute(STREAM_HIDDEN_ATTRIBUTE)).toBe(false), {
			timeout: 2000,
		});
		expect(reply.getAttribute("aria-busy")).toBe("true");
		expect(activity.open).toBe(false);
		expect(shown(reply.querySelector("[data-activity-label=done]"))).toBe(true);
		expect(shown(reply.querySelector("[data-activity-label=busy]"))).toBe(false);
	});

	test("a stop while it is thinking leaves the thinking open", async () => {
		let reply = mount({ pause: 2000 });
		let activity = reply.querySelector<HTMLDetailsElement>("[data-slot=activity]")!;
		let reveal = revealStream(reply, { interval: 5 });

		await vi.waitFor(() => expect(reply.textContent).toContain("Ran the tests"));
		reveal.stop();
		expect(activity.open).toBe(true);
	});
});

describe("Activity right to left", () => {
	test("points a closed step's chevron left and an open one's down", () => {
		rightToLeft();
		let chevron = mount().querySelector<HTMLElement>("[data-activity-chevron]")!;
		chevron.style.transition = "none";
		let details = chevron.closest("details")!;

		details.open = false;
		expect(facing(chevron, "right")).toBe("left");
		details.open = true;
		expect(facing(chevron, "right")).toBe("down");
	});
});
