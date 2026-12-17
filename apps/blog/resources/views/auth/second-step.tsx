/**
 * The page between a signed-in editor and the CMS when their sign-in took one step: it says why
 * they are asked and hands them to the identity provider, which brings them back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { fg } from "@sdxc/u/color";
import { contents, gap, grid, place } from "@sdxc/u/layout";
import { m, maxIs } from "@sdxc/u/size";
import { text, textAlign } from "@sdxc/u/typography";
import { Button, Form, Heading } from "@sdxc/ui";

import { BlogLayout } from "~/resources/layouts/blog";
import routes from "~/routes/web";

/** Groups type contracts used by the second-step view. */
export namespace SecondStepView {
	/** Server-provided state for rendering the page. */
	export interface Model {
		/** The page to come back to, carried on the form's action as `next`. */
		next: string | null;
	}
}

/** Builds the page's renderer; its form loads a full page, since it leads to another origin. */
export function SecondStepView() {
	return ({ model, assets }: { model: SecondStepView.Model; assets: DocumentAssets }) => (
		<BlogLayout
			assets={assets}
			title="Confirm it's you"
			description="Confirm it's you to open the CMS"
			activePath={routes.auth.secondStep.index.href()}
		>
			<main mix={[grid(), gap(4), place({ items: "center" }), textAlign("center")]}>
				<Heading level={1} mix={[m(0), text("4xl")]}>
					Confirm it's you
				</Heading>

				<p mix={[m(0), maxIs("55ch"), fg("neutral")]}>
					The CMS needs a code from your authenticator app, on top of your sign-in.
				</p>

				<Form
					action={routes.auth.secondStep.action.href(null, { searchParams: { next: model.next } })}
					method={routes.auth.secondStep.action.method}
					data-rmx-document=""
					mix={[contents()]}
				>
					<Button type="submit" color="brand" size="lg">
						Continue
					</Button>
				</Form>
			</main>
		</BlogLayout>
	);
}
