/**
 * An organization's mark in every size and as initials, in a workspace header, and stacked in a group.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Logo } from "./logo.js";

/** Every size a logo takes. */
const SIZES = ["sm", "md", "lg"] as const;

/** An organization's mark that loads from the page itself. */
const MARK = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path fill="#0f766e" d="M0 0h8v8H0z"/><path d="M2 6 4 2l2 4z" fill="#fff"/></svg>',
)}`;

export default {
	sizes: () => (
		<div mix={vstack({ gap: 4, align: "start" })}>
			<div mix={hstack({ gap: 3, align: "center" })}>
				{SIZES.map((size) => (
					<Logo key={size} size={size}>
						<Logo.Image src={MARK} alt="Acme" />
					</Logo>
				))}
			</div>
			<div mix={hstack({ gap: 3, align: "center" })}>
				{SIZES.map((size) => (
					<Logo key={size} size={size}>
						<Logo.Fallback>AC</Logo.Fallback>
					</Logo>
				))}
			</div>
		</div>
	),
	verified: () => (
		<div mix={hstack({ gap: 3, align: "center" })}>
			<Logo size="lg">
				<Logo.Image src={MARK} alt="Acme" />
				<Logo.Badge role="img" aria-label="Verified organization" />
			</Logo>
			<div mix={vstack({ gap: 0.5, align: "start" })}>
				<p mix={[m(0), text("sm"), weight("semibold"), fg("neutral.emphasis")]}>Acme</p>
				<p mix={[m(0), text("xs"), fg("neutral.muted")]}>12 members · Pro plan</p>
			</div>
		</div>
	),
	group: () => (
		<Logo.Group>
			<Logo>
				<Logo.Image src={MARK} alt="Acme" />
			</Logo>
			<Logo>
				<Logo.Fallback>NW</Logo.Fallback>
			</Logo>
			<Logo>
				<Logo.Fallback>SX</Logo.Fallback>
			</Logo>
			<Logo.Group.Count>+4</Logo.Group.Count>
		</Logo.Group>
	),
} satisfies Stories;
