# The Story comments page, opened through a real browser the way a visitor reaches it.
#
# @see https://sdxc.dev/docs/operations-and-testing/testing
# @see https://sdxc.dev/docs/building-remix-apps/wire-the-router

use browser

test "Story comments page loads" {
	when {
		browser.open "/story-comments"
	}
	then {
		expect browser.heading "Story comments"
	}
}
