/**
 * Taking the subscription list out and bringing another one in, which are the same errand read
 * in two directions and so share a section.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor } from "@sdxc/u/general";
import { flex, flexWrap, gap, vstack } from "@sdxc/u/layout";
import { maxIs, mie, pb, pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";
import { Button, LinkButton } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app/settings-section";

import type { SectionNote as SectionNoteView } from "~/resources/views/settings/section-note";

import { FILE_FIELD } from "~/app/http/fields";
import { SETTINGS_ANCHORS } from "~/resources/components/settings-area";
import SectionNote from "~/resources/views/settings/section-note";
import routes from "~/routes/web";

/** Ties the import field to the label naming it. */
const IMPORT_FILE_ID = "settings-import-file";

/** Ties the file picker to the passage saying what it is asking for. */
const IMPORT_DESCRIPTION_ID = "settings-import-description";

/**
 * What the file picker offers first: the extension a subscription list is exported under,
 * and the media types a reader's own export is served as.
 */
const IMPORT_ACCEPT = ".opml,.xml,application/xml,text/xml";

export namespace TransferSection {
	export interface Props {
		intl: I18n;
		/** What the last import did, or `null` for an ordinary visit. */
		note: SectionNoteView.Note | null;
	}
}

/**
 * Renders both directions, with what an import made of its document at the top.
 */
export default function TransferSection(handle: Handle<TransferSection.Props>) {
	return () => {
		let { intl, note } = handle.props;

		return (
			<SettingsSection id={SETTINGS_ANCHORS.data} save="instant">
				<SettingsSection.Header>
					<SettingsSection.Title>{intl.t("feeds.transfer.legend")}</SettingsSection.Title>
				</SettingsSection.Header>
				<SettingsSection.Card>
					<SectionNote note={note} />

					<SettingsSection.Row>
						<SettingsSection.Label>{intl.t("settings.data.export")}</SettingsSection.Label>
						<SettingsSection.Control>
							{/** Outlined rather than quiet: a bare label reads as a sentence, not as the
							 * control that hands a reader a file. */}
							<div mix={[flex(), flexWrap("wrap"), gap(2)]}>
								<LinkButton
									href={routes.feeds.export.href()}
									color="neutral"
									variant="outline"
									size="sm"
									data-rmx-document=""
								>
									{intl.t("feeds.transfer.export")}
								</LinkButton>
								<LinkButton
									href={routes.dataExport.href()}
									color="neutral"
									variant="outline"
									size="sm"
									title={intl.t("feeds.transfer.exportAllDescription")}
									data-rmx-document=""
								>
									{intl.t("feeds.transfer.exportAll")}
								</LinkButton>
							</div>
						</SettingsSection.Control>
					</SettingsSection.Row>

					<SettingsSection.Row>
						<SettingsSection.Label for={IMPORT_FILE_ID}>
							{intl.t("feeds.transfer.import.label")}
						</SettingsSection.Label>
						<SettingsSection.Help id={IMPORT_DESCRIPTION_ID}>
							{intl.t("feeds.transfer.import.description")}
						</SettingsSection.Help>
						<SettingsSection.Control>
							{/**
							 * `multipart/form-data` is the encoding that carries a file's bytes along with the
							 * field naming it; url-encoding sends the name the reader picked it under and leaves
							 * the document itself on their disk.
							 */}
							<form
								method="post"
								action={routes.feeds.import.href()}
								encType="multipart/form-data"
								mix={[vstack({ gap: 2, align: "start" }), maxIs("100%")]}
							>
								{/**
								 * A native file input rather than a styled trigger. The trigger hides the input
								 * behind a button-like label, so nothing on the page says which file was chosen —
								 * and without script there is nothing to say it with.
								 */}
								<input
									id={IMPORT_FILE_ID}
									type="file"
									name={FILE_FIELD}
									accept={IMPORT_ACCEPT}
									aria-describedby={IMPORT_DESCRIPTION_ID}
									mix={[
										maxIs("100%"),
										text("sm"),
										fg("neutral.muted"),
										cursor("pointer"),
										/**
										 * The platform draws this control, and only its button half can be restyled —
										 * which is the half worth restyling.
										 */
										when("&::file-selector-button", [
											mie(3),
											pi(3),
											pb(1),
											rounded("md"),
											border({ color: "neutral.strong", width: 1 }),
											bg("transparent"),
											fg("neutral"),
											text("sm"),
											weight("medium"),
											cursor("pointer"),
										]),
										when("&:hover::file-selector-button", bg("neutral.tint")),
									]}
								/>

								<Button type="submit" color="brand" size="sm">
									{intl.t("feeds.transfer.import.submit")}
								</Button>
							</form>
						</SettingsSection.Control>
					</SettingsSection.Row>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
