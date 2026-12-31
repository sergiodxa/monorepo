/**
 * The press kit's opening: the wide photo with the avatar over its edge, who the author is, and
 * the way to the form and the photos.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { absolute, flexWrap, gap, grid, hstack, insBe, insIs, relative } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { aspect, bleed, circle, is, m, maxIs, mbe, pbs, width } from "@sdxc/u/size";
import { balance, leading, text, tracking } from "@sdxc/u/typography";
import { Heading, Link, LinkButton } from "@sdxc/ui";

import type { PressKit } from "~/app/services/press-kit";

import routes from "~/routes/web";

/** The kit's URL in `locale`, which a shared link keeps regardless of the reader's browser. */
export function kitHref(locale: string, hash = ""): string {
	return `${routes.press.index.href()}?lang=${locale}${hash}`;
}

/**
 * The cover: the wide photo with the avatar overlapping its lower edge, then the name, tagline
 * and intro, and the two things an organizer usually came for.
 */
export function Cover(handle: Handle<{ kit: PressKit }>) {
	return () => {
		let { kit } = handle.props;
		let [avatar, cover] = kit.photos;

		return (
			<header mix={[grid(), gap(6)]}>
				<div mix={[hstack({ gap: 4, justify: "end", align: "center" }), flexWrap("wrap")]}>
					<Link
						href={kitHref(kit.otherLanguage.locale)}
						hreflang={kit.otherLanguage.locale}
						lang={kit.otherLanguage.locale}
						mix={[text("sm")]}
					>
						{kit.otherLanguage.label}
					</Link>
					<Link href={routes.pressMarkdown.href() + `?lang=${kit.locale}`} mix={[text("sm")]}>
						{kit.labels.viewMarkdown}
					</Link>
				</div>

				<div mix={[relative(), bleed(4), mbe(4)]}>
					{cover ? (
						<img
							src={cover.src}
							alt={cover.alt}
							width={cover.width}
							height={cover.height}
							mix={[
								width("100%"),
								aspect("widescreen"),
								rounded("xl"),
								shadow("md"),
								raw({ objectFit: "cover", display: "block" }),
							]}
						/>
					) : null}
					{avatar ? (
						<img
							src={avatar.src}
							alt={avatar.alt}
							width={avatar.width}
							height={avatar.height}
							mix={[
								absolute(),
								circle(),
								is(24),
								at("md", is(32)),
								bg("brand.tint"),
								border({ width: 4, color: "neutral.bg-tint" }),
								shadow("lg"),
								insIs(6),
								insBe(-12),
								raw({ objectFit: "cover" }),
							]}
						/>
					) : null}
				</div>

				<div mix={[grid(), gap(3), pbs(10)]}>
					<Heading level={1} mix={[m(0), text("5xl"), tracking("tight"), balance()]}>
						Sergio Xalambrí
					</Heading>
					<p mix={[m(0), text("xl"), fg("neutral.muted"), balance()]}>{kit.tagline}</p>
					<p mix={[m(0), leading("relaxed"), maxIs("65ch")]}>{kit.intro}</p>
				</div>

				<div mix={[hstack({ gap: 3, align: "center" }), flexWrap("wrap")]}>
					<LinkButton href="#contact" color="brand">
						{kit.labels.contact}
					</LinkButton>
					<LinkButton href="#photos" variant="outline">
						{kit.labels.photos}
					</LinkButton>
				</div>
			</header>
		);
	};
}
