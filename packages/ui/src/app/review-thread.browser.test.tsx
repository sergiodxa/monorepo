/**
 * Reads a review thread in a real browser: open with its reply and resolve forms aimed at
 * the thread's frame, resolved and outdated folded to one line, a suggestion drawn as a small
 * diff with its apply form, pending comments badged, an excerpt above, and dark as light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { diffLines } from "@sdxc/diff";
import { afterEach, beforeEach, describe, expect, onTestFinished, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";

import { Timeline } from "../components/timeline.js";
import { facing, rightToLeft } from "../test/direction.js";

import { ReviewThread } from "./review-thread.js";

import "../reset.css";
import "../theme.css";

const LABELS: ReviewThread.Labels = {
	reply: "Reply",
	replyPlaceholder: "Reply…",
	resolve: "Resolve conversation",
	unresolve: "Unresolve conversation",
	suggestion: "Suggested change",
	applySuggestion: "Apply suggestion",
	columns: {
		oldNumber: "Original file line number",
		newNumber: "Diff line number",
		oldText: "Original file line",
		change: "Diff line change",
	},
};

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
	brand: [250, 0.15],
	neutral: [250, 0.01],
	success: [150, 0.15],
	warning: [85, 0.16],
	danger: [25, 0.2],
};

/** Two comments, the second one unsent. */
function Comments() {
	return () => (
		<ReviewThread.Comments>
			<Timeline.Comment id="discussion_r1">
				<Timeline.Avatar>
					<span>A</span>
				</Timeline.Avatar>
				<Timeline.Card>
					<Timeline.Header>
						<Timeline.Line>
							<Timeline.Actor>ana</Timeline.Actor>
							<Timeline.Description>commented</Timeline.Description>
							<Timeline.Time>2d ago</Timeline.Time>
						</Timeline.Line>
					</Timeline.Header>
					<Timeline.Body>
						<p>Should this be 50?</p>
					</Timeline.Body>
				</Timeline.Card>
			</Timeline.Comment>
			<Timeline.Comment id="discussion_r2">
				<Timeline.Avatar>
					<span>B</span>
				</Timeline.Avatar>
				<Timeline.Card>
					<Timeline.Header>
						<Timeline.Line>
							<Timeline.Actor>ben</Timeline.Actor>
							<Timeline.Description>
								commented <ReviewThread.Pending>Pending</ReviewThread.Pending>
							</Timeline.Description>
							<Timeline.Time>now</Timeline.Time>
						</Timeline.Line>
					</Timeline.Header>
					<Timeline.Body>
						<p>Yes, see the spec.</p>
					</Timeline.Body>
				</Timeline.Card>
			</Timeline.Comment>
		</ReviewThread.Comments>
	);
}

/** What a test thread holds beyond its comments and forms. */
interface MountOptions {
	resolved?: boolean;
	outdated?: boolean;
	resolvedSummary?: string;
	excerpt?: ReviewThread.Lines;
	suggestion?: ReviewThread.Lines & { applyAction?: string };
}

/** A one-line suggestion, as `@sdxc/diff` computes it. */
const SUGGESTION = diffLines("let value5 = 5;\n", "let value5 = 50;\n").hunks;

let mounted: RenderResult | undefined;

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
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
	document.documentElement.removeAttribute("style");
	document.documentElement.classList.remove("dark");
});

/** Mounts a thread and returns its root. */
function mount(options: MountOptions = {}): HTMLElement {
	let { resolved, outdated, resolvedSummary, excerpt, suggestion } = options;
	mounted = render(
		<ReviewThread
			id="thread-1"
			frame="thread-1"
			resolved={resolved}
			outdated={outdated}
			labels={LABELS}
		>
			{resolved ? <ReviewThread.Summary>{resolvedSummary}</ReviewThread.Summary> : null}
			{!resolved && outdated ? (
				<ReviewThread.Summary>
					<ReviewThread.Outdated>Outdated</ReviewThread.Outdated>
					{excerpt ? <ReviewThread.Path>{excerpt.path}</ReviewThread.Path> : null}
				</ReviewThread.Summary>
			) : null}
			{excerpt ? <ReviewThread.Excerpt {...excerpt} /> : null}
			<Comments />
			{suggestion ? (
				<ReviewThread.Suggestion {...suggestion}>
					<input type="hidden" name="csrf" value="token" />
				</ReviewThread.Suggestion>
			) : null}
			<ReviewThread.Footer>
				<ReviewThread.Reply action="/threads/1/replies">
					<input type="hidden" name="csrf" value="token" />
				</ReviewThread.Reply>
				<ReviewThread.Resolve action="/threads/1/resolve">
					<input type="hidden" name="csrf" value="token" />
				</ReviewThread.Resolve>
			</ReviewThread.Footer>
		</ReviewThread>,
	);
	return document.querySelector<HTMLElement>('[data-slot="review-thread"]')!;
}

describe("ReviewThread open", () => {
	test("shows its comments, a reply box and Resolve, every form reloading the thread's frame", () => {
		let root = mount();
		let reply = root.querySelector<HTMLFormElement>('[data-slot="review-thread-reply"]')!;
		let resolve = root.querySelector<HTMLFormElement>('[data-slot="review-thread-resolve"]')!;

		expect(root.getAttribute("data-state")).toBe("open");
		expect(root.querySelector("details")).toBeNull();
		expect(root.querySelectorAll('[data-slot="timeline-comment"]')).toHaveLength(2);
		expect(reply.method).toBe("post");
		expect(reply.getAttribute("action")).toBe("/threads/1/replies");
		expect(reply.getAttribute("data-rmx-target")).toBe("thread-1");
		expect(reply.querySelector("textarea")!.name).toBe("body");
		expect(reply.querySelector<HTMLInputElement>('input[name="csrf"]')!.value).toBe("token");
		expect(resolve.getAttribute("data-rmx-target")).toBe("thread-1");
		expect(resolve.querySelector<HTMLInputElement>('input[name="resolved"]')!.value).toBe("true");
		expect(resolve.textContent).toBe("Resolve conversation");
	});

	test("badges an unsent comment as pending, and only that one", () => {
		let root = mount();
		let pending = root.querySelectorAll('[data-slot="review-thread-pending"]');

		expect(pending).toHaveLength(1);
		expect(pending[0]!.closest('[data-slot="timeline-comment"]')!.id).toBe("discussion_r2");
		expect(pending[0]!.textContent).toBe("Pending");
	});

	test("draws the code it is about above the comments on the timeline", () => {
		let root = mount({ excerpt: { path: "app/routes.ts", hunks: SUGGESTION, language: "ts" } });
		let excerpt = root.querySelector<HTMLElement>('[data-slot="review-thread-excerpt"]')!;
		let comments = root.querySelector('[data-slot="timeline"]')!;

		expect(excerpt.querySelector("figcaption")!.textContent).toBe("app/routes.ts");
		expect(excerpt.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			comments.getBoundingClientRect().top,
		);
		expect(excerpt.querySelector("[id]")).toBeNull();
	});
});

describe("ReviewThread folded", () => {
	test("turns its chevron without motion under reduced motion", async () => {
		await cdp().send("Emulation.setEmulatedMedia", {
			features: [{ name: "prefers-reduced-motion", value: "reduce" }],
		});
		onTestFinished(async () => {
			await cdp().send("Emulation.setEmulatedMedia", { features: [] });
		});
		let root = mount({
			resolved: true,
			resolvedSummary: "ana marked this conversation as resolved",
		});
		let chevron = root.querySelector<SVGElement>("summary svg")!;
		expect(getComputedStyle(chevron).transitionDuration).toBe("0s");
	});

	test("folds a resolved thread to one line that opens on a click, offering Unresolve", async () => {
		let root = mount({
			resolved: true,
			resolvedSummary: "ana marked this conversation as resolved",
		});
		let details = root.querySelector("details")!;
		let summary = root.querySelector("summary")!;

		expect(root.getAttribute("data-state")).toBe("resolved");
		expect(details.open).toBe(false);
		expect(summary.textContent).toBe("ana marked this conversation as resolved");
		expect(summary.getBoundingClientRect().height).toBeLessThan(48);

		await userEvent.click(summary);
		expect(details.open).toBe(true);
		expect(root.querySelector('[data-slot="review-thread-resolve"]')!.textContent).toBe(
			"Unresolve conversation",
		);
		expect(root.querySelector<HTMLInputElement>('input[name="resolved"]')!.value).toBe("false");
	});

	test("folds an outdated thread behind its label and path, keeping the original excerpt", () => {
		let root = mount({ outdated: true, excerpt: { path: "app/routes.ts", hunks: SUGGESTION } });
		let summary = root.querySelector("summary")!;

		expect(root.getAttribute("data-state")).toBe("outdated");
		expect(root.querySelector("details")!.open).toBe(false);
		expect(summary.querySelector('[data-slot="review-thread-outdated"]')!.textContent).toBe(
			"Outdated",
		);
		expect(summary.textContent).toContain("app/routes.ts");
		expect(root.querySelector('[data-slot="review-thread-excerpt"]')).not.toBeNull();
	});
});

describe("ReviewThread suggestion", () => {
	test("draws the change as a small diff with its marks and an apply form for the frame", () => {
		let root = mount({
			suggestion: {
				path: "app/routes.ts",
				hunks: SUGGESTION,
				language: "ts",
				applyAction: "/threads/1/apply",
			},
		});
		let block = root.querySelector<HTMLElement>('[data-slot="review-thread-suggestion"]')!;
		let apply = block.querySelector<HTMLFormElement>('[data-slot="review-thread-apply"]')!;
		let rows = [...block.querySelectorAll("tbody tr:not([data-hunk])")];

		expect(block.textContent).toContain("Suggested change");
		expect(rows.map((row) => row.getAttribute("data-kind"))).toEqual(["del", "add"]);
		expect(rows[1]!.querySelector("mark")!.textContent).toBe("50");
		expect(apply.getAttribute("action")).toBe("/threads/1/apply");
		expect(apply.getAttribute("data-rmx-target")).toBe("thread-1");
		expect(apply.textContent).toBe("Apply suggestion");
	});
});

describe("ReviewThread parts", () => {
	test("an open thread draws no summary, and a part renders alone", () => {
		let root = mount();
		expect(root.querySelector("summary")).toBeNull();
		mounted?.cleanup();
		mounted = render(<ReviewThread.Path>app/routes.ts</ReviewThread.Path>);
		expect(document.querySelector('[data-slot="review-thread-path"]')!.textContent).toBe(
			"app/routes.ts",
		);
	});
});

describe("ReviewThread themes", () => {
	test("is designed in dark as in light, and fits a phone without sideways scroll", async () => {
		let root = mount({ suggestion: { path: "app/routes.ts", hunks: SUGGESTION } });
		let added = root.querySelector<HTMLElement>('tr[data-kind="add"] > td:last-child')!;
		let lightRoot = getComputedStyle(root).backgroundColor;
		let lightAdded = getComputedStyle(added).backgroundColor;

		document.documentElement.classList.add("dark");
		expect(getComputedStyle(root).backgroundColor).not.toBe(lightRoot);
		expect(getComputedStyle(added).backgroundColor).not.toBe(lightAdded);

		await page.viewport(375, 812);
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
	});
});

describe("ReviewThread spacing", () => {
	/** The space between each pair of neighbours in the thread, in pixels. */
	function gaps(root: HTMLElement): number[] {
		let details = root.querySelector("details")!;
		let boxes = [...details.children].map((child) => child.getBoundingClientRect());
		return boxes.slice(1).map((box, index) => Math.round(box.top - boxes[index]!.bottom));
	}

	test("a folded thread is exactly as tall as its summary", () => {
		let root = mount({ resolved: true, resolvedSummary: "ana resolved this" });
		let details = root.querySelector("details")!;
		expect(details.getBoundingClientRect().height).toBeCloseTo(
			root.querySelector("summary")!.getBoundingClientRect().height,
			0,
		);
	});

	test("an open thread sets its parts 0.75rem apart", () => {
		let root = mount({ resolved: true, resolvedSummary: "ana resolved this" });
		root.querySelector("details")!.open = true;
		expect(gaps(root).length).toBeGreaterThan(0);
		expect(new Set(gaps(root))).toEqual(new Set([12]));
	});
});

describe("ReviewThread right to left", () => {
	test("points a folded thread's chevron left and an open one's down", () => {
		rightToLeft();
		let root = mount({ resolved: true, resolvedSummary: "ana resolved this" });
		let chevron = root.querySelector<SVGElement>("summary svg")!;
		chevron.style.transition = "none";
		let thread = chevron.closest("details")!;

		thread.open = false;
		expect(facing(chevron, "down")).toBe("left");
		thread.open = true;
		expect(facing(chevron, "down")).toBe("down");
	});
});
