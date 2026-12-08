/**
 * The frame of a checkout page as parts: the form with its steps on one side and the order
 * summary on the other, held in view as the form scrolls. On a phone the summary comes first,
 * so the buyer sees the total before the steps and the form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

/** From this width the summary moves into its own column. */
const WIDE = "(min-width: 56rem)";

/** The marker attribute the layout places its parts by. */
const PART = "data-checkout-layout-part";

/** Prop types for {@link CheckoutLayout} and its parts. */
export namespace CheckoutLayout {
	/** Every native `<div>` attribute. */
	export interface Props extends TagProps<"div"> {}

	/** Every native `<div>` attribute. */
	export interface PartProps extends TagProps<"div"> {}
}

/**
 * Renders one column on a phone, `.Summary` then `.Steps` then `.Main`, whatever order they
 * are written in. From 56rem `.Main` takes the flexible column under `.Steps` and `.Summary`
 * a 24rem column beside both; the whole frame stops at 70rem.
 *
 * @example
 * <CheckoutLayout>
 * 	<CheckoutLayout.Steps><StepIndicator … /></CheckoutLayout.Steps>
 * 	<CheckoutLayout.Summary><OrderSummary collapsible>…</OrderSummary></CheckoutLayout.Summary>
 * 	<CheckoutLayout.Main><form method="post">…</form></CheckoutLayout.Main>
 * </CheckoutLayout>
 */
export function CheckoutLayout(handle: Handle<CheckoutLayout.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="checkout-layout"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							gridTemplateAreas: '"summary" "steps" "main"',
							gap: "1.5rem",
							inlineSize: "100%",
							maxInlineSize: "70rem",
							marginInline: "auto",
							boxSizing: "border-box",
							[`& > [${PART}=summary]`]: { gridArea: "summary" },
							[`& > [${PART}=steps]`]: { gridArea: "steps" },
							[`& > [${PART}=main]`]: { gridArea: "main" },
							[`@media ${WIDE}`]: {
								gridTemplateColumns: "minmax(0, 1fr) 24rem",
								gridTemplateAreas: '"steps summary" "main summary"',
								gridTemplateRows: "auto 1fr",
								columnGap: "3rem",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The order on a tinted band, sticky to the top from 56rem so the total stays in view. It
 * stacks what it holds, such as an `OrderSummary` then payment marks or a returns promise.
 */
CheckoutLayout.Summary = function CheckoutLayoutSummary(handle: Handle<CheckoutLayout.PartProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="checkout-layout-summary"
				{...rest}
				data-checkout-layout-part="summary"
				mix={mergeMix(
					[
						raw({
							display: "grid",
							alignContent: "start",
							gap: "1.25rem",
							padding: "1rem",
							borderRadius: "var(--ui-radius-lg, 0.75rem)",
							backgroundColor: "var(--ui-neutral-bg-tint)",
							[`@media ${WIDE}`]: {
								position: "sticky",
								insetBlockStart: "1.5rem",
								alignSelf: "start",
								padding: "1.5rem",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The progress through checkout, such as a step indicator, above the form. */
CheckoutLayout.Steps = function CheckoutLayoutSteps(handle: Handle<CheckoutLayout.PartProps>) {
	return () => (
		<div data-slot="checkout-layout-steps" {...handle.props} data-checkout-layout-part="steps" />
	);
};

/** The form of the current step, in the flexible column. */
CheckoutLayout.Main = function CheckoutLayoutMain(handle: Handle<CheckoutLayout.PartProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="checkout-layout-main"
				{...rest}
				data-checkout-layout-part="main"
				mix={mergeMix([raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
};
