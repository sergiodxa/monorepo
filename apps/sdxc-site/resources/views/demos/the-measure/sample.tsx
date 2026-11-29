/**
 * The free-chapter band: the offer and an email form beside the chapter's first page, with
 * a direct download for a reader who would rather not leave an address. The form posts to
 * an example endpoint that returns the reader to this page, on the note confirming the send.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DownloadIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { combine, raw } from "@sdxc/u/general";
import { flexCol, flexRow, hstack, items, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Button, Link, TextField } from "@sdxc/ui";
import { FeatureBand, LandingHeader } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";
import { css } from "remix/component";

import { renderNearView } from "~/resources/views/demos/near-view";
import BookSamplePage from "~/resources/views/demos/the-measure/sample-page";

/**
 * Renders the offer beside the page from the `lg` container up. The field and button share
 * a row from `sm`, so the address and the action read as one step.
 *
 * @returns The render function producing the band.
 */
export default function BookSample() {
	return () => (
		<FeatureBand id="sample" mix={[renderNearView(450, 895)]} layout="split">
			<FeatureBand.Copy>
				<LandingHeader>
					<LandingHeader.Eyebrow>Free chapter</LandingHeader.Eyebrow>
					<LandingHeader.Title>Read chapter 2 before you buy</LandingHeader.Title>
					<LandingHeader.Description>
						The whole chapter on measure, 24 pages, plus the video lesson that goes with it. One
						email with the files, and <strong>nothing after that</strong> unless you ask.
					</LandingHeader.Description>
				</LandingHeader>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<form method="post" action="/examples/book/sample-chapter#chapter-sent">
						<div
							mix={[
								combine([
									flexCol(),
									raw({ display: "flex", gap: "0.75rem" }),
									at("sm", [flexRow(), items("end")]),
								]),
							]}
						>
							<TextField
								type="email"
								name="email"
								autoComplete="email"
								placeholder="you@studio.com"
								required
								mix={[raw({ flex: "1" })]}
							>
								<TextField.Label>Email address</TextField.Label>
							</TextField>
							<Button type="submit" color="brand" mix={[landingCtaChrome()]}>
								Send me chapter 2
							</Button>
						</div>
						<p
							id="chapter-sent"
							role="status"
							mix={css({
								display: "none",
								margin: "0.75rem 0 0",
								padding: "0.75rem 1rem",
								borderInlineStart: "3px solid var(--ui-brand-fg)",
								backgroundColor: "var(--ui-neutral-bg-tint)",
								color: "var(--ui-neutral-fg-emphasis)",
								scrollMarginBlock: "6rem",
								"&:target": { display: "block" },
							})}
						>
							Chapter 2 is on its way, with the video lesson. (This is a demo, so no email was
							sent.)
						</p>
					</form>
					<p mix={[m(0), hstack({ gap: 2, align: "start" }), text("sm"), fg("neutral.muted")]}>
						<DownloadIcon
							aria-hidden="true"
							mix={[
								raw({
									inlineSize: "1rem",
									blockSize: "1rem",
									flexShrink: "0",
									marginBlockStart: "0.125rem",
								}),
							]}
						/>
						<span>
							Rather skip the email?{" "}
							<Link href="/examples/book/sample-chapter.pdf" mix={[weight("medium")]}>
								Download the PDF
							</Link>{" "}
							{"(2.1\u00a0MB)"}
						</span>
					</p>
				</div>
			</FeatureBand.Copy>
			<FeatureBand.Media>
				<BookSamplePage />
			</FeatureBand.Media>
		</FeatureBand>
	);
}
