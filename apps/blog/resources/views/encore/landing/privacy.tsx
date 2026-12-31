/**
 * The band of Encore's landing that says what the game keeps, which is nothing, and links the
 * policy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { CheckIcon } from "@sdxc/icons";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { block, hstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { inLanguage } from "~/config/encore";
import { nearView } from "~/resources/views/app-pages/near-view";
import { copyOf } from "~/resources/views/encore/parts";
import routes from "~/routes/web";

/**
 * Privacy as plain facts, each one checked against the app's code, set as a centered row of
 * checked pills under the promise: no account, no microphone, no tracking, cards on the
 * device and the Watch talking straight to the phone.
 *
 * @returns The render function producing the band.
 */
export function Privacy(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<LandingSection id="privacy" tone="tinted" inset align="center" mix={[nearView(520)]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t.privacy.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						{t.privacy.title.split("\n").map((line) => (
							<span key={line} mix={[block()]}>
								{line}
							</span>
						))}
					</LandingHeader.Title>
					<LandingHeader.Description>
						{t.privacy.description}
						<span mix={[block(), raw({ marginBlockStart: "0.75rem" })]}>
							<Link href={inLanguage(routes.encore.privacy.href(), t.locale)}>
								{t.privacy.policy}
							</Link>
						</span>
					</LandingHeader.Description>
				</LandingHeader>
				<ul
					mix={[
						hstack({ gap: 3, align: "center", justify: "center" }),
						raw({ flexWrap: "wrap", maxInlineSize: "52rem", marginInline: "auto" }),
						m(0),
						p(0),
						raw({ listStyle: "none" }),
					]}
				>
					{t.privacy.checks.map((check) => (
						<li
							key={check}
							mix={[
								hstack({ gap: 2, align: "center" }),
								rounded("full"),
								text("sm"),
								raw({
									paddingBlock: "0.5rem",
									paddingInline: "0.875rem 1rem",
									backgroundColor: "var(--app-card)",
									boxShadow: "inset 0 0 0 1px var(--ui-landing-hairline)",
								}),
							]}
						>
							<CheckIcon
								size={16}
								aria-hidden="true"
								mix={[raw({ color: "var(--app-accent)", flexShrink: "0" })]}
							/>
							{check}
						</li>
					))}
				</ul>
			</LandingSection>
		);
	};
}
