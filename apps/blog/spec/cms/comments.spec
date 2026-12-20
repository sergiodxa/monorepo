# The Comments page, opened through a real browser the way a visitor reaches it.
#
# @see https://sdxc.dev/docs/operations-and-testing/testing
# @see https://sdxc.dev/docs/building-remix-apps/wire-the-router

use browser

test "Comments page loads" {
	when {
		browser.open "/cms/comments"
	}
	then {
		expect browser.heading "Comments"
	}
}
