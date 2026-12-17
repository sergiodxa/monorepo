# Opens a signed-in browser session for one of the two fixed accounts, for a test's
# `given`. New accounts are created with a mailed code, which no spec can read, so
# `seed_accounts` writes these two with a password first; calling it every time is what
# lets any spec run alone on a fresh database.
#
# The password step posts to the auth server's own client and asks for
# `openid offline_access`, the scope the server's own sign-in asks for: only
# `offline_access` earns the refresh token `/auth/callback` needs to open a session.
# `/` is opened first because that visit creates the client's row.
#
# The password input is addressed by its `name` attribute, since `<input type="password">`
# exposes no ARIA role.
command login(email, password) {
	let creds = { email: email, password: password }
	seed_accounts
	browser.open "http://localhost:3002/"
	browser.navigate "http://localhost:3002/authorize?response_type=code&client_id=d12d3901-3cbe-468b-adf5-ac3d3e015728&redirect_uri=http://localhost:3002/auth/callback&state=spec-login&scope=openid+offline_access&prompt=login"
	browser.fill textbox "Email address" with creds.email
	browser.click button "Continue"
	# The form waits for the bot check, when its keys are set, before it is sent.
	eventually within 10s {
		expect browser.heading "Enter your password"
	}
	browser.fill field "password" with creds.password
	browser.click button "Continue"
	# The POST answers with a redirect chain (…/auth/callback sets the session
	# cookie, then → /account/sessions). agent-browser returns from the click before
	# that chain lands, and a navigation issued too early aborts it before the cookie
	# is written; two read-only URL observations let the chain finish undisturbed, so
	# the caller's first navigation is already authenticated.
	browser.url
	browser.url
}
