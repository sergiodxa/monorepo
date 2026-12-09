```typescript {% title="app/http/middleware/security.ts" %}
import type { CSP, SecurityHeaders } from "@sdxc/security-headers";

import { securityHeaders } from "@sdxc/security-headers/middleware";
import { remixCsp } from "@sdxc/security-headers/remix";
import { csp } from "remix/middleware/csp";

const CONTENT_SECURITY_POLICY: CSP.Directives = {
	defaultSrc: ["self"],
	scriptSrc: ["self", "nonce"],
	frameAncestors: ["none"],
};

const SECURITY_POLICY: SecurityHeaders.Policy = {
	strictTransportSecurity: { maxAge: 63072000, includeSubDomains: true },
	referrerPolicy: "strict-origin-when-cross-origin",
	xFrameOptions: "DENY",
	permissionsPolicy: { camera: [], microphone: [], geolocation: [] },
};

export const SECURITY_MIDDLEWARE = [
	csp({ policy: ({ nonce }) => remixCsp(CONTENT_SECURITY_POLICY, nonce) }),
	securityHeaders(SECURITY_POLICY),
];
```
