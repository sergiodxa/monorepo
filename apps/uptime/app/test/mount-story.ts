/**
 * Mounts a story in a browser test with the stylesheets the pages ship, so a test can measure the
 * same state a person looks at in the stories.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

export { mountStory } from "@sdxc/stories/test";
