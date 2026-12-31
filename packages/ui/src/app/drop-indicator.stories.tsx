/**
 * The bar that marks where a drag would land: a checklist to reorder by its grips, and a bar laid
 * over a row's edge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on, ref } from "@remix-run/component";
import { GripVerticalIcon } from "@sdxc/icons";
import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, touchAction, userSelect } from "@sdxc/u/general";
import { absolute, hstack, insBs, insIs, relative, vstack } from "@sdxc/u/layout";
import { is, m, maxIs, p, pb, pi } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { Badge } from "../components/badge.js";
import { Header } from "../components/header.js";
import { Item } from "../components/item.js";

import { DragSession } from "./behaviors/drag-session.js";
import { DropIndicator } from "./drop-indicator.js";
import { dragReorder } from "./mixins/drag-reorder.js";

/** One step of the release. */
interface Step {
	id: string;
	name: string;
	owner: string;
}

/** The queue the list opens with, in the order it would run. */
const STEPS: Step[] = [
	{ id: "lint", name: "Lint and typecheck", owner: "CI" },
	{ id: "tests", name: "Unit and integration tests", owner: "CI" },
	{ id: "migrate", name: "Run pending migrations", owner: "Platform" },
	{ id: "deploy", name: "Deploy to production", owner: "Platform" },
];

/** The steps with one moved beside another, its old place closed first so it lands exactly there. */
function moveStep(
	steps: readonly Step[],
	sourceId: string,
	targetId: string,
	position: DragSession.Position,
): Step[] {
	let source = steps.find((step) => step.id === sourceId);
	let remaining = steps.filter((step) => step.id !== sourceId);
	let target = remaining.findIndex((step) => step.id === targetId);
	if (source === undefined || target === -1) return [...steps];
	let place = position === "before" ? target : target + 1;
	return [...remaining.slice(0, place), source, ...remaining.slice(place)];
}

/** A reorderable release checklist, hydrated so the bars mark a live drop position. */
export const ReleaseChecklist = clientEntry(
	import.meta.url,
	function ReleaseChecklist(handle: Handle) {
		let session = new DragSession();
		let steps = [...STEPS];

		let followDrag = ref((_node, signal) => {
			session.addEventListener("change", () => void handle.update(), { signal });
		});

		/**
		 * Whether a drop now would land in the gap above the step at `index`, which the upper half
		 * of that step and the lower half of the one above it both point at.
		 */
		function isGapActive(index: number) {
			let { target } = session;
			if (target?.position === "before") return target.key === steps[index]?.id;
			return target?.position === "after" && target.key === steps[index - 1]?.id;
		}

		return () => (
			<div mix={[vstack({ gap: 2, align: "stretch" }), is("100%"), maxIs("26rem"), followDrag]}>
				<div mix={[hstack({ gap: 2, align: "center", justify: "between" })]}>
					<Header>Release checklist</Header>
					<Badge color="neutral">{session.active ? "Dragging" : "Drag a grip"}</Badge>
				</div>

				<ol
					mix={[
						m(0),
						p(0),
						vstack({ gap: 1, align: "stretch" }),
						userSelect("none"),
						dragReorder(session),
						on<HTMLOListElement, "ui:reorder">("ui:reorder", (event) => {
							steps = moveStep(steps, event.sourceKey, event.targetKey, event.position);
							void handle.update();
						}),
					]}
				>
					{steps.map((step, index) => (
						<li key={step.id} data-rmx-key={step.id} mix={[vstack({ gap: 1, align: "stretch" })]}>
							{index === 0 ? <DropIndicator isDropTarget={isGapActive(0)} /> : null}
							<Item>
								<Item.Media>
									<button
										type="button"
										data-drag-handle
										aria-label={`Reorder ${step.name}`}
										mix={[cursor("grab"), touchAction("none"), fg("neutral"), p(0), text("sm")]}
									>
										<GripVerticalIcon />
									</button>
								</Item.Media>
								<Item.Content>
									<Item.Title>
										{String(index + 1)}. {step.name}
									</Item.Title>
									<Item.Description>Runs on {step.owner}</Item.Description>
								</Item.Content>
							</Item>
							<DropIndicator isDropTarget={isGapActive(index + 1)} />
						</li>
					))}
				</ol>
			</div>
		);
	},
);

/** The tasks in the list, in their current order. */
const TASKS = [
	{ id: "notes", label: "Write release notes" },
	{ id: "ship", label: "Ship 2.0" },
	{ id: "announce", label: "Announce on the blog" },
];

/** The row whose top edge the held task would land on. */
const DROP_TARGET_KEY = "ship";

export default {
	reorderList: () => <ReleaseChecklist />,
	overRowEdge: () => (
		<div
			role="list"
			aria-label="Launch tasks"
			mix={[vstack({ gap: 2, align: "stretch" }), is("18rem")]}
		>
			{TASKS.map((task) => (
				<div
					key={task.id}
					role="listitem"
					mix={[
						relative(),
						pi(3),
						pb(2),
						rounded("md"),
						border({ color: "neutral.border", width: 1 }),
						text("sm"),
					]}
				>
					<DropIndicator
						isDropTarget={task.id === DROP_TARGET_KEY}
						mix={[absolute(), insIs(0), insBs("-0.0625rem")]}
					/>
					{task.label}
				</div>
			))}
		</div>
	),
} satisfies Stories;
