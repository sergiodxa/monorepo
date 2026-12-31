/**
 * Tests for the certificate section of a monitor's page: what its badge claims agrees with the
 * text below it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToStream } from "remix/component/server";
import { expect, test } from "vitest";

import { STORY_INTL } from "~/app/test/stories";
import monitors from "~/resources/views/monitors/detail.stories";

const NOT_CONFIGURED = STORY_INTL.t("page.monitor.ssl.status.unknown");

test("a certificate still being looked up is never called not configured", async () => {
	let stream = renderToStream(monitors.certificatePending(), { resolveFrame: () => "" });
	let markup = await new Response(stream).text();
	expect(markup).not.toContain(NOT_CONFIGURED);
});
