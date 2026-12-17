/**
 * The layout of a field in an account or admin form: caption and help on the left, the control
 * and what it answers on the right, so a wide card has no empty half. A narrow card stacks them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { css } from "remix/component";

/** The width a settings card needs for the two columns; any other container keeps the stack. */
const WIDE_CARD = "@container ui-settings-card (min-width: 40rem)";

/**
 * Lays out a field's own element. Its `<label>` and every `data-caption` child go on the left;
 * the control and its messages go on the right, starting on the label's line.
 *
 * Give a plain `<div>` no other layout, whose gap would win over the columns' own.
 *
 * @example
 * <TextField name="name" mix={[splitField()]}>…</TextField>
 */
export function splitField() {
	return css({
		[WIDE_CARD]: {
			display: "grid",
			gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)",
			gridTemplateRows: "auto 1fr",
			columnGap: "2rem",
			rowGap: "0.25rem",
			alignItems: "start",
			"& > *": { gridColumn: "2" },
			"& > :is(label, [data-caption])": { gridColumn: "1", gridRow: "2" },
			"& > :is(label, [data-caption]):first-child": { gridRow: "1", paddingBlockStart: "0.625rem" },
			"& > :not(label, [data-caption], [role=status], [id$=-error])": { gridRow: "1 / span 2" },
			"& > [id$=-error]": { marginBlockStart: "0.25rem" },
		},
	});
}
