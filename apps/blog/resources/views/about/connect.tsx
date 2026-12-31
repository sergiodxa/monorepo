/**
 * The about page's invitations to write: a panel with a card for each reason, and the button that
 * starts it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat, vstack } from "@sdxc/u/layout";
import { bleed, m, minIs, p } from "@sdxc/u/size";
import { pretty, text, weight } from "@sdxc/u/typography";
import { Heading, LinkButton } from "@sdxc/ui";

import type { AboutPage } from "~/app/services/about-page";

/** The reasons somebody may write, each with the button that starts it. */
export function Connect(
	handle: Handle<{ title: string; note: string; invitations: ReadonlyArray<AboutPage.Invitation> }>,
) {
	return () => {
		let { invitations, note, title } = handle.props;
		return (
			<section
				aria-labelledby="connect"
				mix={[
					grid(),
					gap(5),
					p(5),
					bleed(4),
					minIs(0),
					border({ width: 1, color: "neutral" }),
					rounded("xl"),
					bg("neutral.bg-tint-hover"),
				]}
			>
				<div mix={[vstack({ gap: 1 })]}>
					<Heading level={2} id="connect" mix={[m(0), text("2xl")]}>
						{title}
					</Heading>
					<p mix={[m(0), fg("neutral.muted")]}>{note}</p>
				</div>
				<ul
					mix={[
						m(0),
						p(0),
						grid(),
						gap(4),
						gridTemplate({ columns: repeat("auto-fit", "minmax(min(100%, 13rem), 1fr)") }),
						raw({ listStyle: "none" }),
					]}
				>
					{invitations.map((invitation) => (
						<li
							key={invitation.title}
							mix={[
								grid(),
								gap(2),
								p(4),
								rounded("lg"),
								bg("neutral.bg-tint"),
								border({ width: 1, color: "neutral" }),
								gridTemplate({ rows: "auto 1fr auto" }),
							]}
						>
							<span mix={[weight("semibold")]}>{invitation.title}</span>
							<span mix={[text("sm"), fg("neutral.muted"), pretty()]}>{invitation.detail}</span>
							<LinkButton href={invitation.href} size="sm" variant="outline">
								{invitation.action}
							</LinkButton>
						</li>
					))}
				</ul>
			</section>
		);
	};
}
