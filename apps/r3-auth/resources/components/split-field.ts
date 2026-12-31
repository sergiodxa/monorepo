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

/** Outranks the element's stacked layout, whichever of the two the page inserts first. */
const OVER_OWN_LAYOUT = "&:not(#\\#)";

/**
 * Lays out a field's own element: its `<label>` and `data-caption` children on the left, the
 * control and its messages on the right. Mark a message that is neither an error nor a status
 * `data-message`. In a wide card it wins over any other layout the element has.
 *
 * @example
 * <TextField name="name" mix={[splitField()]}>…</TextField>
 */
export function splitField() {
	return css({
		[WIDE_CARD]: {
			[OVER_OWN_LAYOUT]: {
				display: "grid",
				gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)",
				gridTemplateRows: "auto auto auto 1fr",
				columnGap: "2rem",
				rowGap: "0",
				alignItems: "start",
			},
			"& > *": { gridColumn: "2" },
			"& > :is(label, [data-caption])": {
				gridColumn: "1",
				gridRow: "2 / span 3",
				marginBlockStart: "0.25rem",
			},
			"& > :is(label, [data-caption]):first-child": {
				gridRow: "1",
				marginBlockStart: "0",
				paddingBlockStart: "0.625rem",
			},
			"& > :not(label, [data-caption], [data-message], [role=status], [id$=-error])": {
				gridRow: "1 / span 2",
			},
			"& > :is([data-message], [role=status])": { marginBlockStart: "0.25rem" },
			"& > [id$=-error]": { marginBlockStart: "0.5rem" },
		},
	});
}
