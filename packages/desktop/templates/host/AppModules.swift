/**
 * The hook an app's own Swift registers through. `sdxc-desktop build` compiles the files in
 * `native.sources` with a generated `appNativeModules()` listing their `NativeModule`
 * classes; an app without any compiles this empty list instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if !DESKTOP_APP_MODULES
/// The app's own modules: none, since the config lists no `native.sources`.
@MainActor
func appNativeModules() -> [NativeModule] {
	[]
}
#endif
