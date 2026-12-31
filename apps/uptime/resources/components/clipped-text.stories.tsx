/**
 * A short line, one that ends in an ellipsis, and a machine's value that wraps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { DKIM_KEY, LONG_NAME } from "~/app/test/story-records";
import ClippedText from "~/resources/components/clipped-text";
import RecordName from "~/resources/components/record-name";
import WrappingCode from "~/resources/components/wrapping-code";

export default {
	short: () => <ClippedText text="Home page" />,
	clipped: () => <ClippedText text={LONG_NAME} />,
	recordName: () => <RecordName text={LONG_NAME} />,
	wrappingCode: () => <WrappingCode text={DKIM_KEY} />,
} satisfies Stories;
