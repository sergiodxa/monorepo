/**
 * View for the press kit: a cover with the author's photos and name, then quick facts, bios
 * to copy, downloadable photos, topics, open-source work, past appearances and talk formats,
 * ending in the invitation form. Every state the form reaches renders here, in either language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Honeypot } from "@sdxc/honeypot";

import { gap, grid } from "@sdxc/u/layout";
import { minIs } from "@sdxc/u/size";
import { Form } from "@sdxc/ui";

import type { PressKit } from "~/app/services/press-kit";

import { BlogLayout } from "~/resources/layouts/blog";
import { Appearances } from "~/resources/views/press/appearances";
import { Bios } from "~/resources/views/press/bios";
import { Cover } from "~/resources/views/press/cover";
import { Facts } from "~/resources/views/press/facts";
import { Formats } from "~/resources/views/press/formats";
import { Invitation } from "~/resources/views/press/invitation";
import { Links } from "~/resources/views/press/links";
import { OpenSource } from "~/resources/views/press/open-source";
import { Photos } from "~/resources/views/press/photos";
import { Topics } from "~/resources/views/press/topics";
import routes from "~/routes/web";

/**
 * Types used by the press kit renderer.
 */
export namespace PressView {
	/** The state the controller reached, which picks the form's alert or the confirmation. */
	export type State = Invitation.State;

	/** The form's values as the organizer typed them, keyed by field name. */
	export type Values = Invitation.Values;

	/** Data required to render the page. */
	export interface Model {
		kit: PressKit;
		state: State;
		values: Values;
		/** Validation issues by field, already worded in the kit's language. */
		issues: ReadonlyArray<Form.Issue>;
		/** Freshly issued trap fields; `sent` renders no form and needs none. */
		honeypot?: Honeypot.Fields;
	}
}

/**
 * The page.
 *
 * @returns View function rendering the press kit for the controller's state.
 */
export function PressView() {
	return ({ model, assets }: { model: PressView.Model; assets: DocumentAssets }) => {
		let { kit } = model;
		let labels = kit.labels;

		return (
			<BlogLayout
				assets={assets}
				locale={kit.locale}
				title={kit.title}
				description={kit.description}
				activePath={routes.press.index.href()}
				translated
			>
				<main mix={[grid(), gap(12), minIs(0)]}>
					<Cover kit={kit} />

					<Facts title={labels.facts} facts={kit.facts} />

					<Bios bios={kit.bios} labels={labels} />

					<Photos photos={kit.photos} labels={labels} />

					<Topics title={labels.topics} topics={kit.topics} />

					<OpenSource title={labels.openSource} openSource={kit.openSource} />

					<Appearances title={labels.appearances} appearances={kit.appearances} />

					<Formats title={labels.formats} formats={kit.formats} />

					<Links title={labels.links} links={kit.links} />

					<Invitation
						kit={kit}
						state={model.state}
						values={model.values}
						issues={model.issues}
						honeypot={model.honeypot}
					/>
				</main>
			</BlogLayout>
		);
	};
}
