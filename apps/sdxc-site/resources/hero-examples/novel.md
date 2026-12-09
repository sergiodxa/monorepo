```typescript {% title="resources/novel/scenes/opening.ts" %}
import { createScene } from "@sdxc/novel";

import { ASSETS, CAST, SCENES } from "~/resources/novel/declarations";

export default createScene(SCENES.prologue.opening, (ctx) => [
	ctx.show(ASSETS.backgrounds.cafe, { transition: "fade" }),
	ctx.play(ASSETS.ambience.rain),
	ctx.enter(CAST.mika, { at: "center", expression: "smile" }),
	ctx.say(CAST.mika, "opening.hello"),
	ctx.choose(
		{
			"opening.coffee": [ctx.set("cups", (cups) => cups + 1), ctx.goto(SCENES.prologue.counter)],
			"opening.leave": [ctx.ending("endings.rain")],
		},
		{ prompt: "opening.ask" },
	),
]);
```
