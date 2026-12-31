/**
 * A series over its art, as the billboard of a home page and as the shorter head of its own
 * page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Button } from "../components/button.js";
import { LinkButton } from "../components/link-button.js";
import { StoryPage } from "../test/story-page.js";

import { TitleHero } from "./title-hero.js";

/** The series over its art, on the dark ground the hero fades into. */
function Tidewater(handle: Handle<{ size: TitleHero.Size }>) {
	return () => (
		<StoryPage>
			<div
				class="dark"
				mix={css({
					overflow: "clip",
					backgroundColor: "var(--ui-bg)",
					"--ui-title-hero-inset": "clamp(1.25rem, 5vw, 4rem)",
				})}
			>
				<TitleHero size={handle.props.size} aria-labelledby="tidewater">
					<TitleHero.Art>
						<span
							mix={css({
								background:
									"radial-gradient(circle at 76% 24%, oklch(0.9 0.08 85) 0 6%, transparent 7%), radial-gradient(ellipse at 76% 30%, oklch(0.8 0.08 85 / 0.35), transparent 40%), linear-gradient(oklch(0.2 0.05 235), oklch(0.5 0.09 205) 68%, oklch(0.24 0.05 220))",
							})}
						/>
					</TitleHero.Art>
					<TitleHero.Eyebrow>Original series</TitleHero.Eyebrow>
					<TitleHero.Title
						id="tidewater"
						level={1}
						mix={css({ fontFamily: "Didot, 'Bodoni 72', Georgia, serif", fontWeight: 400 })}
					>
						Tidewater
					</TitleHero.Title>
					<TitleHero.Facts>
						<TitleHero.Rating>16+</TitleHero.Rating>
						<span>2026</span>
						<span>2 seasons</span>
						<span>Drama · Mystery</span>
					</TitleHero.Facts>
					<TitleHero.Summary>
						When the last ferry of the year comes in a passenger short, the harbourmaster starts
						asking questions the island has spent forty winters not answering.
					</TitleHero.Summary>
					<TitleHero.Actions>
						<LinkButton href="#play" color="brand">
							Play S1:E1
						</LinkButton>
						<Button variant="surface">My List</Button>
					</TitleHero.Actions>
				</TitleHero>
			</div>
		</StoryPage>
	);
}

export default {
	feature: () => <Tidewater size="feature" />,
	title: () => <Tidewater size="title" />,
} satisfies Stories;
