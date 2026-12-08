/**
 * Runs the merge box in a real browser: each precondition is its own toned row, the split button
 * merges with the method picked from its radio menu by keyboard alone, a blocked box keeps the
 * button on screen, disabled and described by its reason, and a settled box offers its follow-up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { CheckRuns } from "./check-runs.js";
import { MergeBox } from "./merge-box.js";

import "../reset.css";
import "../theme.css";

/** Lightness of each palette step, so every tone the theme reads resolves to a real colour. */
const STEPS: Record<number, number> = {
	50: 0.97,
	100: 0.94,
	200: 0.88,
	300: 0.8,
	400: 0.7,
	500: 0.62,
	600: 0.55,
	700: 0.48,
	800: 0.4,
	900: 0.32,
	950: 0.24,
};

/** Hue and chroma per tone, as an app's palette would set them. */
const HUES: Record<string, [hue: number, chroma: number]> = {
	brand: [75, 0.13],
	neutral: [75, 0.008],
	success: [150, 0.15],
	warning: [85, 0.16],
	danger: [25, 0.2],
};

/** English strings for every state. */
const LABELS: MergeBox.Labels = {
	methods: { merge: "Merge pull request", squash: "Squash and merge", rebase: "Rebase and merge" },
	methodDetails: {
		merge: "All commits will be added to the base branch via a merge commit.",
		squash: "The commits will be combined into one commit in the base branch.",
		rebase: "The commits will be rebased and added to the base branch.",
	},
	chooseMethod: "Choose a merge method",
	status: {
		blocked: "Merging is blocked: 1 approving review is required.",
		conflicts: "This branch has conflicts that must be resolved before it can merge.",
	},
};

/** Every precondition met. */
function ReadyRows() {
	return () => (
		<>
			<MergeBox.Row tone="success">
				<MergeBox.RowTitle>Changes approved</MergeBox.RowTitle>
				<MergeBox.RowDetail>1 approving review</MergeBox.RowDetail>
			</MergeBox.Row>
			<MergeBox.Row tone="success">
				<MergeBox.RowTitle>All checks have passed</MergeBox.RowTitle>
				<MergeBox.RowDetail>24 successful checks</MergeBox.RowDetail>
			</MergeBox.Row>
			<MergeBox.Row tone="success">
				<MergeBox.RowTitle>No conflicts with base branch</MergeBox.RowTitle>
			</MergeBox.Row>
		</>
	);
}

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width = 720): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** The element matching `selector` inside `root`, failing the test when it is missing. */
function find<T extends Element = HTMLElement>(root: Element, selector: string): T {
	let element = root.querySelector<T>(selector);
	if (!element) throw new Error(`missing ${selector}`);
	return element;
}

/** Keeps the next submit of `form` in the page and resolves with what it would have posted. */
function nextSubmit(form: HTMLFormElement): Promise<FormData> {
	return new Promise((resolve) => {
		form.addEventListener(
			"submit",
			(event) => {
				event.preventDefault();
				resolve(new FormData(form, event.submitter));
			},
			{ once: true },
		);
	});
}

beforeEach(async () => {
	await page.viewport(1024, 768);
	for (let [tone, [hue, chroma]] of Object.entries(HUES)) {
		for (let [step, lightness] of Object.entries(STEPS)) {
			document.documentElement.style.setProperty(
				`--ui-color-${tone}-${step}`,
				`oklch(${lightness} ${chroma} ${hue})`,
			);
		}
	}
});

afterEach(() => {
	document.documentElement.removeAttribute("style");
	document.body.replaceChildren();
});

describe("MergeBox", () => {
	test("draws one ruled row per precondition with a toned icon, title and detail", () => {
		let host = mount(
			<MergeBox state="blocked">
				<MergeBox.Row tone="warning" data-row="reviews">
					<MergeBox.RowTitle>Review required</MergeBox.RowTitle>
					<MergeBox.RowDetail>1 approval needed</MergeBox.RowDetail>
				</MergeBox.Row>
				<MergeBox.Row tone="danger" data-row="checks">
					<MergeBox.RowTitle>Some checks failed</MergeBox.RowTitle>
				</MergeBox.Row>
				<MergeBox.Row tone="success" data-row="conflicts">
					<MergeBox.RowTitle>No conflicts with base branch</MergeBox.RowTitle>
				</MergeBox.Row>
				<MergeBox.Control action="/merge" labels={LABELS} />
			</MergeBox>,
		);
		let rows = [...host.querySelectorAll<HTMLElement>('[data-slot="merge-box-row"]')];

		expect(rows.map((row) => row.dataset.row)).toEqual(["reviews", "checks", "conflicts"]);
		expect(rows[1]!.querySelector('[data-slot="merge-box-row-detail"]')).toBeNull();
		expect(rows.map((row) => row.dataset.tone)).toEqual(["warning", "danger", "success"]);
		expect(find(rows[0]!, '[data-slot="merge-box-row-detail"]').textContent).toBe(
			"1 approval needed",
		);
		let icons = rows.map((row) => find(row, '[data-slot="merge-box-icon"]'));
		let fills = icons.map((icon) => getComputedStyle(icon).backgroundColor);
		expect(new Set(fills).size).toBe(3);
		let shapes = icons.map((icon) => icon.querySelector("svg")!.innerHTML);
		expect(new Set(shapes).size).toBe(3);
		expect(getComputedStyle(rows[1]!).borderTopWidth).toBe("1px");
	});

	test("holds a CheckRuns list inside the checks row", () => {
		let host = mount(
			<MergeBox state="ready">
				<MergeBox.Row tone="success" data-row="checks">
					<MergeBox.RowTitle>All checks have passed</MergeBox.RowTitle>
					<MergeBox.RowBody>
						<CheckRuns
							items={[{ name: "test", state: "success" as const }]}
							stateOf={(run) => run.state}
							labels={{
								counts: {
									failure: (n) => `${n} failing`,
									pending: (n) => `${n} pending`,
									success: (n) => `${n} successful`,
									skipped: (n) => `${n} skipped`,
									cancelled: (n) => `${n} cancelled`,
								},
								summary: (list, total) => `${list} ${total === 1 ? "check" : "checks"}`,
								states: {
									failure: "Failed",
									pending: "In progress",
									success: "Passed",
									skipped: "Skipped",
									cancelled: "Cancelled",
								},
								empty: "No checks",
							}}
						>
							{(run) => (
								<CheckRuns.Run key={run.name} state={run.state}>
									<CheckRuns.Name>{run.name}</CheckRuns.Name>
								</CheckRuns.Run>
							)}
						</CheckRuns>
					</MergeBox.RowBody>
				</MergeBox.Row>
				<MergeBox.Control action="/merge" labels={LABELS} />
			</MergeBox>,
		);

		expect(find(host, '[data-row="checks"] summary').textContent).toContain("1 successful check");
	});

	test("merges with the method picked from the menu, by keyboard alone", async () => {
		let host = mount(
			<MergeBox state="ready">
				<ReadyRows />
				<MergeBox.Control action="/merge" labels={LABELS} />
			</MergeBox>,
		);
		let form = find<HTMLFormElement>(host, "form");
		let submit = find<HTMLButtonElement>(host, '[data-slot="merge-box-submit"]');
		let toggle = find<HTMLButtonElement>(host, '[data-slot="merge-box-toggle"]');
		let menu = find(host, '[data-slot="merge-box-methods"]');

		expect(form.getAttribute("method")).toBe("post");
		expect(submit.formMethod).toBe("post");
		expect(submit.disabled).toBe(false);
		await expect.element(page.getByRole("button", { name: "Merge pull request" })).toBeVisible();

		submit.focus();
		await userEvent.keyboard("{Tab}");
		expect(document.activeElement).toBe(toggle);
		await expect.element(page.getByRole("button", { name: "Choose a merge method" })).toBeVisible();

		await userEvent.keyboard("{Enter}");
		expect(menu.matches(":popover-open")).toBe(true);
		await userEvent.keyboard("{Tab}");
		expect((document.activeElement as HTMLInputElement).value).toBe("merge");
		await userEvent.keyboard("{ArrowDown}");
		expect((document.activeElement as HTMLInputElement).value).toBe("squash");
		expect((document.activeElement as HTMLInputElement).checked).toBe(true);
		await expect.element(page.getByRole("button", { name: "Squash and merge" })).toBeVisible();

		await userEvent.keyboard("{Escape}");
		expect(menu.matches(":popover-open")).toBe(false);
		expect(document.activeElement).toBe(toggle);

		let posted = nextSubmit(form);
		submit.focus();
		await userEvent.keyboard("{Enter}");
		expect((await posted).getAll("method")).toEqual(["squash"]);
	});

	test("starts on the default method and posts any extra fields", async () => {
		let host = mount(
			<MergeBox state="ready">
				<MergeBox.Control
					action="/merge"
					labels={LABELS}
					methods={["squash", "rebase"]}
					defaultMethod="rebase"
				>
					<input type="hidden" name="csrf" value="token" />
				</MergeBox.Control>
			</MergeBox>,
		);
		let form = find<HTMLFormElement>(host, "form");

		expect(host.querySelectorAll('input[name="method"]')).toHaveLength(2);
		expect(find(host, '[data-slot="merge-box-submit"]').innerText).toBe("Rebase and merge");
		let posted = nextSubmit(form);
		find<HTMLButtonElement>(host, '[data-slot="merge-box-submit"]').click();
		let data = await posted;
		expect(data.get("method")).toBe("rebase");
		expect(data.get("csrf")).toBe("token");
	});

	test("fills the button with the checks' success colour only when it can merge", () => {
		let fill = (state: MergeBox.State) => {
			let host = mount(
				<MergeBox state={state}>
					<ReadyRows />
					<MergeBox.Control action="/merge" labels={LABELS} />
				</MergeBox>,
			);
			let submit = getComputedStyle(find(host, '[data-slot="merge-box-submit"]')).backgroundColor;
			let met = getComputedStyle(
				find(host, '[data-tone="success"] [data-slot="merge-box-icon"]'),
			).backgroundColor;
			host.remove();
			return { submit, met };
		};

		let ready = fill("ready");
		expect(ready.submit).toBe(ready.met);
		for (let state of ["blocked", "conflicts"] as const) {
			let { submit, met } = fill(state);
			expect(submit, state).not.toBe(met);
		}
	});

	for (let state of ["blocked", "conflicts"] as const) {
		test(`keeps the button on screen when ${state}, disabled and described by its reason`, async () => {
			let host = mount(
				<MergeBox state={state}>
					<ReadyRows />
					<MergeBox.Control action="/merge" labels={LABELS} />
				</MergeBox>,
			);
			let submit = find<HTMLButtonElement>(host, '[data-slot="merge-box-submit"]');
			let toggle = find<HTMLButtonElement>(host, '[data-slot="merge-box-toggle"]');
			let reason = LABELS.status[state]!;

			expect(submit.disabled).toBe(true);
			expect(toggle.disabled).toBe(true);
			expect(submit.checkVisibility()).toBe(true);
			for (let button of [submit, toggle]) {
				let id = button.getAttribute("aria-describedby")!;
				expect(document.getElementById(id)!.textContent).toBe(reason);
			}
			await expect.element(page.getByText(reason)).toBeVisible();
			await expect
				.element(page.getByRole("button", { name: "Merge pull request" }))
				.toHaveAccessibleDescription(reason);
		});
	}

	test("replaces the control with the outcome and its follow-up once merged", () => {
		let host = mount(
			<MergeBox state="merged">
				<MergeBox.Outcome>
					<MergeBox.OutcomeMessage>Pull request merged and closed</MergeBox.OutcomeMessage>
					<MergeBox.FollowUp>
						<form method="post" action="/branches/delete">
							<button type="submit">Delete branch</button>
						</form>
					</MergeBox.FollowUp>
				</MergeBox.Outcome>
			</MergeBox>,
		);

		expect(host.querySelector('[data-slot="merge-box-form"]')).toBeNull();
		expect(find(host, '[data-slot="merge-box-status"]').textContent).toBe(
			"Pull request merged and closed",
		);
		expect(find(host, '[data-slot="merge-box-follow-up"] button').textContent).toBe(
			"Delete branch",
		);
	});

	test("tints a closed outcome apart from a merged one", () => {
		let merged = mount(
			<MergeBox state="merged">
				<MergeBox.Outcome />
			</MergeBox>,
		);
		let closed = mount(
			<MergeBox state="closed">
				<MergeBox.Outcome>
					<MergeBox.OutcomeMessage>Pull request closed without merging</MergeBox.OutcomeMessage>
				</MergeBox.Outcome>
			</MergeBox>,
		);
		let fill = (host: HTMLElement) =>
			getComputedStyle(find(host, '[data-slot="merge-box-icon"]')).backgroundColor;

		expect(fill(merged)).not.toBe(fill(closed));
		expect(merged.querySelector('[data-slot="merge-box-status"]')).toBeNull();
		expect(find(closed, '[data-slot="merge-box-status"]').textContent).toBe(
			"Pull request closed without merging",
		);
	});

	test("fits a 375px phone without scrolling the page sideways", async () => {
		await page.viewport(375, 812);
		let host = mount(
			<MergeBox state="blocked">
				<ReadyRows />
				<MergeBox.Control action="/merge" labels={LABELS} />
			</MergeBox>,
			343,
		);

		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
		let box = find(host, '[data-slot="merge-box"]');
		expect(box.getBoundingClientRect().width).toBeLessThanOrEqual(343);
		let form = find(host, "form");
		expect(form.scrollWidth).toBeLessThanOrEqual(form.clientWidth);
	});
});
