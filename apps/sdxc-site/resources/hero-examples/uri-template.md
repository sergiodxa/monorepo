```typescript {% title="app/services/github.ts" %}
import { unwrap } from "@sdxc/result";
import { UriTemplate } from "@sdxc/uri-template";

const ISSUES = unwrap(UriTemplate.parse("/repos/{owner}/{repo}/issues{?state,labels}"));

let path = unwrap(ISSUES.expand({ owner: "remix-run", repo: "remix", labels: ["bug", "v3"] }));
// "/repos/remix-run/remix/issues?labels=bug,v3"

let response = await fetch(new URL(path, "https://api.github.com"));

ISSUES.match(path);
// success({ owner: "remix-run", repo: "remix", labels: ["bug", "v3"] })
```
