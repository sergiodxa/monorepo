/**
 * The last section of a settings page, holding the actions that cannot be undone, as pieces a
 * caller arranges: a heading and description over a danger-bordered card of action rows, each
 * naming its consequences and opening a `Confirm`, so the decision is read twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { container, vstack } from "@sdxc/u/layout";
import { divide, overflow } from "@sdxc/u/overflow";
import { m, minIs, p, pis } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { balance, pretty, text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";

import type { ActionPlacement as ActionPlacementType } from "./styles/action-row.js";

/** The marker attribute the section's and rows' layouts select their parts by. */
const PART = "data-danger-zone-part";

/** Container an action row measures, stacking its button under the text when narrow. */
const ROW_CONTAINER = "ui-danger-zone";

/** Container width from which an end-placed button leaves the stack for the row's end. */
const ROW_WIDE = `@container ${ROW_CONTAINER} (min-width: 32rem)`;

/** Where an action's button sits when `actionPlacement` is omitted. */
const DEFAULT_ACTION_PLACEMENT: DangerZone.ActionPlacement = "below";

/**
 * Prop types for {@link DangerZone} and its parts.
 */
export namespace DangerZone {
	/** Every native `<section>` attribute; name it with a {@link DangerZone.Title} or `aria-label`. */
	export type Props = TagProps<"section">;

	/** What the section shares with its heading. */
	export interface Context {
		/** The heading's id, which names the section. */
		titleId: string;
	}

	/** Where an action's button sits: at the row's end, centred on it, or below its text. */
	export type ActionPlacement = ActionPlacementType;

	/** Every native `<div>` attribute, plus where the row's button sits. */
	export interface ActionProps extends TagProps<"div"> {
		/**
		 * Where the button sits on a wide card: under the text, for a row that lists its
		 * consequences, or at the row's end, centred on it, for a short one. A narrow
		 * card always puts it under the text.
		 *
		 * @default "below"
		 */
		actionPlacement?: ActionPlacement;
	}

	/** What a row shares with its button. */
	export interface ActionContext {
		actionPlacement: ActionPlacement;
	}

	/** Every native `<button>` attribute; `commandfor` names the row's `Confirm`. */
	export type TriggerProps = TagProps<"button">;
}

/**
 * Renders the section, laying out its {@link DangerZone.Title}, {@link DangerZone.Description}
 * and {@link DangerZone.Card} in the order given, each spaced from the one before it.
 *
 * @param handle Runtime handle carrying the section's props.
 * @returns The render function producing the section's markup.
 * @example
 * <DangerZone>
 * 	<DangerZone.Title>Danger zone</DangerZone.Title>
 * 	<DangerZone.Card>
 * 		<DangerZone.Action>
 * 			<DangerZone.ActionTitle>Delete team</DangerZone.ActionTitle>
 * 			<DangerZone.Consequences><li>14 monitors stop checking</li></DangerZone.Consequences>
 * 			<DangerZone.Trigger commandfor="delete-team">Delete team</DangerZone.Trigger>
 * 			<Confirm id="delete-team" … />
 * 		</DangerZone.Action>
 * 	</DangerZone.Card>
 * </DangerZone>
 */
export function DangerZone(handle: Handle<DangerZone.Props, DangerZone.Context>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let titleId = `${handle.id}-title`;
		handle.context.set({ titleId });

		return (
			<section
				aria-labelledby={rest["aria-label"] === undefined ? titleId : undefined}
				data-slot="danger-zone"
				{...rest}
				mix={mergeMix(
					[
						vstack({ gap: 0, align: "stretch" }),
						when(
							`& > [${PART}=description]:not(:first-child)`,
							raw({ marginBlockStart: "0.25rem" }),
						),
						when(`& > [${PART}=card]:not(:first-child)`, raw({ marginBlockStart: "0.75rem" })),
					],
					mix,
				)}
			>
				{children}
			</section>
		);
	};
}

/**
 * The section's heading, which names it.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example <DangerZone.Title>Danger zone</DangerZone.Title>
 */
DangerZone.Title = function DangerZoneTitle(handle: Handle<TagProps<"h2">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(DangerZone) as DangerZone.Context | undefined;
		return (
			<h2
				id={context?.titleId}
				data-slot="danger-zone-title"
				data-danger-zone-part="title"
				{...rest}
				mix={mergeMix(
					[m(0), text("base"), weight("semibold"), fg("neutral.emphasis"), balance()],
					mix,
				)}
			>
				{children}
			</h2>
		);
	};
};

/**
 * A muted line under the section's heading.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the paragraph.
 * @example <DangerZone.Description>These actions cannot be undone.</DangerZone.Description>
 */
DangerZone.Description = function DangerZoneDescription(handle: Handle<TagProps<"p">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<p
				data-slot="danger-zone-description"
				data-danger-zone-part="description"
				{...rest}
				mix={mergeMix([m(0), text("sm"), fg("neutral.muted"), pretty()], mix)}
			>
				{children}
			</p>
		);
	};
};

/**
 * The danger-bordered card holding the section's {@link DangerZone.Action} rows, a rule
 * between each.
 *
 * @param handle Runtime handle carrying the card's props.
 * @returns The render function producing the card.
 * @example <DangerZone.Card><DangerZone.Action>…</DangerZone.Action></DangerZone.Card>
 */
DangerZone.Card = function DangerZoneCard(handle: Handle<TagProps<"div">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="danger-zone-card"
				data-danger-zone-part="card"
				{...rest}
				mix={mergeMix(
					[
						vstack({ gap: 0, align: "stretch" }),
						rounded("lg"),
						border({ color: "danger", width: 1 }),
						bg("var(--ui-settings-card-bg, var(--ui-bg, Canvas))"),
						overflow("hidden"),
						divide("block", "danger"),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
};

/**
 * One irreversible action as a row: its {@link DangerZone.ActionTitle},
 * {@link DangerZone.ActionDescription} and {@link DangerZone.Consequences} stack in one column,
 * and its {@link DangerZone.Trigger} sits under them or at the row's end as `actionPlacement`
 * says. Put the `Confirm` the trigger opens inside the row too; it takes no room while closed.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row's markup.
 * @example
 * <DangerZone.Action actionPlacement="end">
 * 	<DangerZone.ActionTitle>Transfer ownership</DangerZone.ActionTitle>
 * 	<DangerZone.Trigger commandfor="transfer">Transfer…</DangerZone.Trigger>
 * 	<Confirm id="transfer" … />
 * </DangerZone.Action>
 */
DangerZone.Action = function DangerZoneAction(
	handle: Handle<DangerZone.ActionProps, DangerZone.ActionContext>,
) {
	return () => {
		let { actionPlacement = DEFAULT_ACTION_PLACEMENT, children, mix, ...rest } = handle.props;
		handle.context.set({ actionPlacement });

		return (
			<div
				data-slot="danger-zone-action"
				data-action-placement={actionPlacement}
				{...rest}
				mix={mergeMix([container(ROW_CONTAINER)], mix)}
			>
				<div
					data-slot="danger-zone-row"
					mix={[
						p(4),
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							alignItems: "start",
							justifyItems: "stretch",
							rowGap: "0.25rem",
							columnGap: "1.5rem",
							...(actionPlacement === "end"
								? { [ROW_WIDE]: { gridTemplateColumns: "minmax(0, 1fr) auto" } }
								: {}),
						}),
						when(`& > :not([${PART}=control])`, raw({ gridColumn: "1" })),
						raw({
							[`&:has(> :is([${PART}=action-description], [${PART}=consequences]))`]: {
								"--ui-danger-zone-lines": "2",
							},
							[`&:has(> [${PART}=action-description]):has(> [${PART}=consequences])`]: {
								"--ui-danger-zone-lines": "3",
							},
						}),
					]}
				>
					{children}
				</div>
			</div>
		);
	};
};

/**
 * What the action does, the row's first line.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the title.
 * @example <DangerZone.ActionTitle>Delete team</DangerZone.ActionTitle>
 */
DangerZone.ActionTitle = function DangerZoneActionTitle(handle: Handle<TagProps<"p">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<p
				data-slot="danger-zone-action-title"
				data-danger-zone-part="action-title"
				{...rest}
				mix={mergeMix([m(0), text("sm"), weight("medium"), fg("neutral.emphasis")], mix)}
			>
				{children}
			</p>
		);
	};
};

/**
 * A muted line explaining the action.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the description.
 * @example <DangerZone.ActionDescription>Permanently delete Acme Ops.</DangerZone.ActionDescription>
 */
DangerZone.ActionDescription = function DangerZoneActionDescription(handle: Handle<TagProps<"p">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<p
				data-slot="danger-zone-action-description"
				data-danger-zone-part="action-description"
				{...rest}
				mix={mergeMix([m(0), text("sm"), fg("neutral.muted"), pretty()], mix)}
			>
				{children}
			</p>
		);
	};
};

/**
 * What is lost, as a bulleted list of `<li>` children: "14 monitors stop checking", "Invoices
 * stay in Billing".
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 * @example <DangerZone.Consequences><li>Status pages go offline</li></DangerZone.Consequences>
 */
DangerZone.Consequences = function DangerZoneConsequences(handle: Handle<TagProps<"ul">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="danger-zone-consequences"
				data-danger-zone-part="consequences"
				{...rest}
				mix={mergeMix(
					[
						vstack({ gap: 0.5, align: "stretch" }),
						m(0),
						pis(5),
						listStyle("disc"),
						text("sm"),
						fg("neutral.muted"),
					],
					mix,
				)}
			>
				{children}
			</ul>
		);
	};
};

/**
 * The row's danger button, which opens the `Confirm` its `commandfor` names. Under the text it
 * keeps a wider gap from the line above; placed at the end of a wide row it is centred on
 * the whole row.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button in its cell.
 * @example <DangerZone.Trigger commandfor="delete-team">Delete team</DangerZone.Trigger>
 */
DangerZone.Trigger = function DangerZoneTrigger(handle: Handle<DangerZone.TriggerProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(DangerZone.Action) as DangerZone.ActionContext | undefined;
		let end = (context?.actionPlacement ?? DEFAULT_ACTION_PLACEMENT) === "end";
		return (
			<div
				data-slot="danger-zone-control"
				data-danger-zone-part="control"
				mix={[
					minIs(0),
					raw({
						gridColumn: "1",
						justifySelf: "start",
						marginBlockStart: "0.5rem",
						...(end
							? {
									[ROW_WIDE]: {
										gridColumn: "2",
										gridRow: "1 / span var(--ui-danger-zone-lines, 1)",
										alignSelf: "center",
										marginBlockStart: "0",
									},
								}
							: {}),
					}),
				]}
			>
				<Button
					command="show-modal"
					color="danger"
					variant="outline"
					size="sm"
					data-slot="danger-zone-trigger"
					{...rest}
					mix={mix}
				>
					{children}
				</Button>
			</div>
		);
	};
};
