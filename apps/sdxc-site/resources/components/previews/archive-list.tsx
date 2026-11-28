/**
 * Live preview for `ArchiveList`: two years of posts under year headings with their counts,
 * a jump list to each year, and one dense line per post with its day, kind and title, one
 * with a badge after its title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Badge } from "@sdxc/ui";
import { ArchiveList } from "@sdxc/ui/blog/archive-list";

/** The source the page shows, matching the markup below. */
const CODE = `import { Badge } from "@sdxc/ui";
import { ArchiveList } from "@sdxc/ui/blog";

<ArchiveList>
	<ArchiveList.Jump>
		<ArchiveList.JumpLink href="#2026">2026</ArchiveList.JumpLink>
		<ArchiveList.JumpLink href="#2025">2025</ArchiveList.JumpLink>
	</ArchiveList.Jump>
	<ArchiveList.Group id="2026">
		<ArchiveList.Heading>
			2026 <ArchiveList.Count>3 posts</ArchiveList.Count>
		</ArchiveList.Heading>
		<ArchiveList.Entries>
			<ArchiveList.Entry>
				<ArchiveList.Day date="2026-11-18" />
				<ArchiveList.Kind>Tutorial</ArchiveList.Kind>
				<ArchiveList.Main>
					<ArchiveList.Title href="/retries">Retries without a thundering herd</ArchiveList.Title>
					<ArchiveList.Extra><Badge>Updated</Badge></ArchiveList.Extra>
				</ArchiveList.Main>
			</ArchiveList.Entry>
			<ArchiveList.Entry>
				<ArchiveList.Day date="2026-10-02" />
				<ArchiveList.Kind>Note</ArchiveList.Kind>
				<ArchiveList.Title href="/idempotency">Idempotency keys, briefly</ArchiveList.Title>
			</ArchiveList.Entry>
			<ArchiveList.Entry>
				<ArchiveList.Day date="2026-08-21" />
				<ArchiveList.Kind>Link</ArchiveList.Kind>
				<ArchiveList.Title href="/rfc-caching">What the RFC says about caching</ArchiveList.Title>
			</ArchiveList.Entry>
		</ArchiveList.Entries>
	</ArchiveList.Group>
	<ArchiveList.Group id="2025">
		<ArchiveList.Heading>
			2025 <ArchiveList.Count>2 posts</ArchiveList.Count>
		</ArchiveList.Heading>
		<ArchiveList.Entries>
			<ArchiveList.Entry>
				<ArchiveList.Day date="2025-12-30" />
				<ArchiveList.Kind>Essay</ArchiveList.Kind>
				<ArchiveList.Title href="/year-review">A year of small services</ArchiveList.Title>
			</ArchiveList.Entry>
			<ArchiveList.Entry>
				<ArchiveList.Day date="2025-06-11" />
				<ArchiveList.Kind>Tutorial</ArchiveList.Kind>
				<ArchiveList.Title href="/wide-events">Logging one line per request</ArchiveList.Title>
			</ArchiveList.Entry>
		</ArchiveList.Entries>
	</ArchiveList.Group>
</ArchiveList>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "40rem", paddingBlock: "1.5rem" })]}>
			<ArchiveList>
				<ArchiveList.Jump>
					<ArchiveList.JumpLink href="#archive-preview-2026">2026</ArchiveList.JumpLink>
					<ArchiveList.JumpLink href="#archive-preview-2025">2025</ArchiveList.JumpLink>
				</ArchiveList.Jump>
				<ArchiveList.Group id="archive-preview-2026">
					<ArchiveList.Heading>
						2026 <ArchiveList.Count>3 posts</ArchiveList.Count>
					</ArchiveList.Heading>
					<ArchiveList.Entries>
						<ArchiveList.Entry>
							<ArchiveList.Day date="2026-11-18" />
							<ArchiveList.Kind>Tutorial</ArchiveList.Kind>
							<ArchiveList.Main>
								<ArchiveList.Title href="#">Retries without a thundering herd</ArchiveList.Title>
								<ArchiveList.Extra>
									<Badge>Updated</Badge>
								</ArchiveList.Extra>
							</ArchiveList.Main>
						</ArchiveList.Entry>
						<ArchiveList.Entry>
							<ArchiveList.Day date="2026-10-02" />
							<ArchiveList.Kind>Note</ArchiveList.Kind>
							<ArchiveList.Title href="#">Idempotency keys, briefly</ArchiveList.Title>
						</ArchiveList.Entry>
						<ArchiveList.Entry>
							<ArchiveList.Day date="2026-08-21" />
							<ArchiveList.Kind>Link</ArchiveList.Kind>
							<ArchiveList.Title href="#">What the RFC says about caching</ArchiveList.Title>
						</ArchiveList.Entry>
					</ArchiveList.Entries>
				</ArchiveList.Group>
				<ArchiveList.Group id="archive-preview-2025">
					<ArchiveList.Heading>
						2025 <ArchiveList.Count>2 posts</ArchiveList.Count>
					</ArchiveList.Heading>
					<ArchiveList.Entries>
						<ArchiveList.Entry>
							<ArchiveList.Day date="2025-12-30" />
							<ArchiveList.Kind>Essay</ArchiveList.Kind>
							<ArchiveList.Title href="#">A year of small services</ArchiveList.Title>
						</ArchiveList.Entry>
						<ArchiveList.Entry>
							<ArchiveList.Day date="2025-06-11" />
							<ArchiveList.Kind>Tutorial</ArchiveList.Kind>
							<ArchiveList.Title href="#">Logging one line per request</ArchiveList.Title>
						</ArchiveList.Entry>
					</ArchiveList.Entries>
				</ArchiveList.Group>
			</ArchiveList>
		</div>
	),
};
