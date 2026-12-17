/**
 * A short numbered list of what to do, in order: each step is a marker beside its title with
 * anything it needs under it. Setting up an authenticator and waiting for a reset both read as
 * steps this way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { CheckIcon } from "@sdxc/icons";
import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { inlineFlex, items, justify } from "@sdxc/u/layout";
import { bs, is, m, minIs, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

export namespace Step {
	export interface Props {
		/** The step's place in the list, starting at 1. */
		number: number;
		/** The instruction; a `<label>` when the step is a field. */
		title: RemixNode;
		/** Whether the step is behind the person, which swaps its number for a check. */
		done?: boolean;
		/** Whether what follows the title starts under the marker, for a step needing the width. */
		wide?: boolean;
		/** What the step needs or explains. */
		children?: RemixNode;
	}
}

/** The width its card needs before two steps fit beside each other. */
const BESIDE = "@container (min-width: 36rem)";

export namespace StepList {
	export interface Props {
		/** Whether two steps sit side by side in a wide card, rather than leaving half of it empty. */
		beside?: boolean;
		children: RemixNode;
	}
}

/** Renders the list its {@link Step}s go in. */
export default function StepList(handle: Handle<StepList.Props>) {
	return () => {
		let { beside = false, children } = handle.props;

		return (
			<ol
				mix={[
					raw({
						display: "grid",
						gap: "1.5rem 2.5rem",
						listStyle: "none",
						...(beside ? { [BESIDE]: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" } } : {}),
					}),
					m(0),
					p(0),
				]}
			>
				{children}
			</ol>
		);
	};
}

/** Renders one step. */
export function Step(handle: Handle<Step.Props>) {
	return () => {
		let { number, title, done = false, wide = false, children } = handle.props;

		return (
			<li
				mix={[
					raw({
						display: "grid",
						gridTemplateColumns: "1.5rem minmax(0, 1fr)",
						columnGap: "0.75rem",
						rowGap: wide ? "1rem" : "0.25rem",
						alignItems: "start",
						alignContent: "start",
					}),
				]}
			>
				<span
					aria-hidden="true"
					mix={[
						inlineFlex(),
						items("center"),
						justify("center"),
						is(6),
						bs(6),
						rounded("full"),
						text("xs"),
						weight("semibold"),
						...(done
							? [bg("success.bg-tint"), fg("success")]
							: [bg("neutral.bg-tint-pressed"), fg("neutral.emphasis")]),
					]}
				>
					{done ? <CheckIcon size={14} /> : number}
				</span>
				<div mix={[text("sm"), weight("medium"), raw({ lineHeight: "1.5rem" })]}>{title}</div>
				{children && (
					<div mix={[minIs(0), text("sm"), raw({ gridColumn: wide ? "1 / -1" : "2" })]}>
						{children}
					</div>
				)}
			</li>
		);
	};
}
