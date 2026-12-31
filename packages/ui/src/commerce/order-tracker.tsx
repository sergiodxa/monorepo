/**
 * An order on its way: the steps from placed to delivered as a timeline whose rows are done,
 * current or still to come, and an island that follows a text stream of progress so the
 * steps, the headline, the arrival estimate and any map marker on the page move live.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { CheckIcon } from "@sdxc/icons";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionReduce } from "@sdxc/u/responsive";

/** Prop types for {@link OrderSteps}, its parts and {@link OrderLive}. */
export namespace OrderSteps {
	/** Props accepted by {@link OrderSteps}; the host is an `<ol>`. */
	export interface Props<T> extends Omit<TagProps<"ol">, "children"> {
		/** The steps in order; their ids are the same list {@link OrderLive} follows. */
		items: readonly T[];
		/** Reads a step's id, which `current` and each `.Step`'s `step` name it by. */
		stepOf: (item: T) => string;
		/** The id of the step reached; every earlier one is done, and so is the last once reached. */
		current: string;
		/** Draws one step as an {@link OrderSteps.Step}, called for every item in order. */
		children: (item: T, index: number) => RemixNode;
	}

	/** What the timeline shares with its steps. */
	export interface Context {
		steps: string[];
		/** The index of the step reached, marked `aria-current`. */
		reached: number;
	}

	/** Props accepted by {@link OrderSteps.Step}; the children are its label, then a `.Detail`. */
	export interface StepProps extends Omit<TagProps<"li">, "id"> {
		/** The step's id, as the timeline's `stepOf` reads it, which the stream names it by. */
		step: string;
	}

	/** Every native `<span>` attribute. */
	export interface DetailProps extends TagProps<"span"> {}

	/** Props {@link OrderLive} serializes for hydration. */
	export type LiveProps = {
		/**
		 * A URL answering the order's progress as `text/plain`, one line per update:
		 * `<step id> <progress 0–1> <minutes left>`, such as `on-the-way 0.420 9`.
		 */
		src: string;
		/** The id of the element holding the steps, the headline, the estimate and the map. */
		root: string;
		/** The step ids in order; the last one means arrived. */
		steps: string[];
		/** The headline for each step, by step id, written into `[data-order-headline]`. */
		headlines: Record<string, string>;
		/** The words the island writes around the estimate as the order moves. */
		labels: {
			/** Over the estimate while on the way, such as "Arriving in". */
			arriving: string;
			/** Over it once arrived, such as "Delivered". */
			arrived: string;
			/** The estimate once arrived, such as "Arrived". */
			done: string;
			/** The estimate on the way, with `{n}` for the minutes, such as "{n} min". */
			minutes: string;
		};
	};
}

/** Where a step stands against the step reached. */
export function orderStepState(index: number, reached: number): "done" | "current" | "todo" {
	if (index < reached) return "done";
	return index === reached ? "current" : "todo";
}

/**
 * A step's state in a timeline of `count` steps, where reaching the last one completes it:
 * the order has nothing left to wait for.
 */
function timelineState(index: number, reached: number, count: number) {
	return orderStepState(index, reached === count - 1 ? count : reached);
}

/**
 * Renders the steps as a vertical timeline: a filled dot and rail for each done step, a ring
 * that pulses on the current one, and hollow dots for the rest. Reaching the last step fills
 * it too, so a finished order rests. Each `.Step` finds its place by its id among the items'.
 *
 * @example
 * <OrderSteps items={steps} stepOf={(step) => step.id} current="preparing">
 * 	{(step) => <OrderSteps.Step key={step.id} step={step.id}>{step.label}<OrderSteps.Detail>{step.at}</OrderSteps.Detail></OrderSteps.Step>}
 * </OrderSteps>
 */
export function OrderSteps<T>(handle: Handle<OrderSteps.Props<T>, OrderSteps.Context>) {
	return () => {
		let { children, current, items, mix, stepOf, ...rest } = handle.props;
		let steps = items.map((item) => stepOf(item));
		let reached = Math.max(steps.indexOf(current), 0);
		handle.context.set({ steps, reached });
		return (
			<ol
				data-slot="order-steps"
				{...rest}
				mix={mergeMix([raw({ margin: "0", padding: "0", listStyle: "none" })], mix)}
			>
				{items.map((item, index) => children(item, index))}
			</ol>
		);
	};
}

/**
 * One step: its dot and rail, then its label over an optional `.Detail`. A step alone, or
 * one whose id the timeline does not list, draws as still to come.
 *
 * @example <OrderSteps.Step step="shipped">Shipped<OrderSteps.Detail>Scanned in Leeds</OrderSteps.Detail></OrderSteps.Step>
 */
OrderSteps.Step = function OrderStepsStep(handle: Handle<OrderSteps.StepProps>) {
	return () => {
		let { children, mix, step, ...rest } = handle.props;
		let context = handle.context.get(OrderSteps) as OrderSteps.Context | undefined;
		let index = context === undefined ? -1 : context.steps.indexOf(step);
		let reached = context?.reached ?? 0;
		let state = index === -1 ? "todo" : timelineState(index, reached, context?.steps.length ?? 0);
		return (
			<li
				data-slot="order-step"
				{...rest}
				data-order-step={step}
				data-state={state}
				aria-current={index !== -1 && index === reached ? "step" : undefined}
				mix={mergeMix(
					[
						raw({
							position: "relative",
							display: "grid",
							gridTemplateColumns: "1.5rem minmax(0, 1fr)",
							gap: "0.875rem",
							paddingBlockEnd: "1.125rem",
							color: "var(--ui-neutral-fg-muted)",
							"&:last-child": { paddingBlockEnd: "0" },
							"&::before": {
								content: '""',
								position: "absolute",
								insetInlineStart: "calc(0.75rem - 1px)",
								insetBlockStart: "1.5rem",
								insetBlockEnd: "0",
								inlineSize: "2px",
								backgroundColor: "var(--ui-neutral-border)",
							},
							"&:last-child::before": { display: "none" },
							"& [data-dot]": {
								display: "grid",
								placeItems: "center",
								inlineSize: "1.5rem",
								blockSize: "1.5rem",
								borderRadius: "999px",
								boxShadow: "inset 0 0 0 2px var(--ui-neutral-border)",
								backgroundColor: "var(--ui-bg-raised, var(--ui-bg))",
								color: "transparent",
								transition: "background-color 300ms ease, box-shadow 300ms ease",
							},
							"&[data-state='done']": { color: "var(--ui-neutral-fg)" },
							"&[data-state='done']::before": { backgroundColor: "var(--ui-color-brand-600)" },
							"&[data-state='done'] [data-dot]": {
								color: "white",
								backgroundColor: "var(--ui-color-brand-600)",
								boxShadow: "none",
							},
							"&[data-state='current']": {
								color: "var(--ui-neutral-fg-emphasis)",
								fontWeight: "700",
							},
							"&[data-state='current'] [data-dot]": {
								boxShadow: "inset 0 0 0 6px var(--ui-color-brand-600)",
								animation: "ui-order-pulse 1.6s ease-out infinite",
							},
							"@keyframes ui-order-pulse": {
								"0%": {
									outline:
										"0 solid color-mix(in oklch, var(--ui-color-brand-500) 50%, transparent)",
								},
								"100%": { outline: "10px solid transparent" },
							},
						}),
						motionReduce(
							raw({ "& [data-dot]": { transition: "none", animation: "none !important" } }),
						),
					],
					mix,
				)}
			>
				<span data-dot="">
					<CheckIcon aria-hidden="true" size={13} />
				</span>
				<span mix={[raw({ display: "grid", gap: "0.125rem", alignSelf: "center" })]}>
					{children}
				</span>
			</li>
		);
	};
};

/** A line under a step's label in small muted type, such as a date or where the parcel was scanned. */
OrderSteps.Detail = function OrderStepsDetail(handle: Handle<OrderSteps.DetailProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="order-step-detail"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontSize: "0.8125rem",
							fontWeight: "400",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** One progress line read back. */
interface Reading {
	step: string;
	progress: number;
	minutes: number;
}

/**
 * Reads one stream line, or `undefined` for one it cannot.
 *
 * @example parseOrderLine("on-the-way 0.420 9", ["on-the-way"]) // { step: "on-the-way", progress: 0.42, minutes: 9 }
 */
export function parseOrderLine(line: string, steps: string[]): Reading | undefined {
	let [step = "", progress = "", minutes = ""] = line.trim().split(" ");
	let position = Number(progress);
	let left = Number(minutes);
	if (!steps.includes(step) || !Number.isFinite(position) || !Number.isFinite(left))
		return undefined;
	return { step, progress: Math.min(Math.max(position, 0), 1), minutes: left };
}

/** Draws one reading into the page. */
function apply(root: HTMLElement, reading: Reading, props: OrderSteps.LiveProps) {
	let reached = props.steps.indexOf(reading.step);
	for (let row of root.querySelectorAll<HTMLElement>("[data-order-step]")) {
		let index = props.steps.indexOf(row.dataset.orderStep ?? "");
		row.dataset.state = timelineState(index, reached, props.steps.length);
		if (index === reached) row.setAttribute("aria-current", "step");
		else row.removeAttribute("aria-current");
	}
	let arrived = reading.step === props.steps.at(-1);
	let headline = props.headlines[reading.step];
	for (let node of root.querySelectorAll<HTMLElement>("[data-order-headline]")) {
		if (headline !== undefined && node.textContent !== headline) node.textContent = headline;
	}
	for (let node of root.querySelectorAll<HTMLElement>("[data-order-eta]")) {
		node.textContent = arrived
			? props.labels.done
			: props.labels.minutes.replace("{n}", String(reading.minutes));
	}
	for (let node of root.querySelectorAll<HTMLElement>("[data-order-eta-label]")) {
		node.textContent = arrived ? props.labels.arrived : props.labels.arriving;
	}
	root.dataset.orderState = reading.step;
	for (let marker of root.querySelectorAll<SVGElement>("[data-map-marker]")) {
		marker.style.setProperty("--ui-map-progress", String(reading.progress));
	}
	for (let done of root.querySelectorAll<SVGElement>('[data-route-part="done"]')) {
		done.setAttribute("stroke-dasharray", `${reading.progress} 2`);
	}
}

/**
 * Follows an order's progress stream and draws each line as it lands. A dropped connection
 * is retried after a pause while the order is still on its way, so a phone waking from sleep
 * picks the order back up; it stops once the last step arrives.
 */
export const OrderLive: EntryComponent<OrderSteps.LiveProps> = clientEntry(
	"@sdxc/ui/commerce/order-tracker#OrderLive",
	function OrderLive(handle: Handle<OrderSteps.LiveProps>) {
		/** Reads the stream to its end; resolves whether the order arrived. */
		async function follow(root: HTMLElement): Promise<boolean> {
			let response = await fetch(handle.props.src, { signal: handle.signal, cache: "no-store" });
			if (!response.ok || response.body === null) return true;
			let reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
			let buffer = "";
			let arrived = false;
			while (true) {
				let { done, value } = await reader.read();
				if (done) break;
				buffer += value;
				let lines = buffer.split("\n");
				buffer = lines.pop() ?? "";
				for (let line of lines) {
					let reading = parseOrderLine(line, handle.props.steps);
					if (reading === undefined) continue;
					apply(root, reading, handle.props);
					arrived = reading.step === handle.props.steps.at(-1);
				}
			}
			return arrived;
		}

		handle.queueTask(async () => {
			let root = document.getElementById(handle.props.root);
			if (root === null) return;
			let target = root;
			for (let attempt = 0; attempt < 5 && !handle.signal.aborted; attempt++) {
				let arrived = await follow(target).catch(() => false);
				if (arrived || handle.signal.aborted) return;
				await new Promise((resolve) => setTimeout(resolve, 2000));
			}
		});

		return () => <span hidden data-slot="order-live" />;
	},
);
