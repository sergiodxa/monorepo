```tsx {% title="resources/components/device-code.tsx" %}
import type { Handle } from "remix/component";

import { QR } from "@sdxc/qr";
import { QrCode } from "@sdxc/qr/ui";
import { isFailure } from "@sdxc/result";

export function DeviceCode(handle: Handle<{ url: string }>) {
	return () => {
		let encoded = QR.encode(handle.props.url);
		if (isFailure(encoded)) return <a href={handle.props.url}>Open link</a>;

		return <QrCode path={encoded.data.toSVGPath()} label="Scan to sign in on your phone" />;
	};
}
```
