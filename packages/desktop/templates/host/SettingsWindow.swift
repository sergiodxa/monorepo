/**
 * The native Settings window: one SwiftUI control per setting the config declares, in
 * declared order. Controls read and write through `SettingsStore`, so a change made by
 * the server while the window is open shows at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import Combine
import SwiftUI

@MainActor
enum SettingsWindow {
	private static var window: NSWindow?

	/// Brings the Settings window forward, creating it the first time.
	static func show() {
		if let window {
			window.makeKeyAndOrderFront(nil)
			NSApp.activate()
			return
		}
		let controller = NSHostingController(rootView: SettingsForm(model: SettingsModel()))
		controller.sizingOptions = .preferredContentSize
		let window = NSWindow(contentViewController: controller)
		window.title = "\(appConfig?.name ?? appName) Settings"
		window.styleMask = [.titled, .closable]
		window.isReleasedWhenClosed = false
		window.center()
		window.setFrameAutosaveName("\(appName) Settings")
		self.window = window
		window.makeKeyAndOrderFront(nil)
		NSApp.activate()
		Log.write("settings window opened")
	}
}

/// Redraws the form whenever a setting changes, wherever the change came from.
@MainActor
final class SettingsModel: ObservableObject {
	private var subscription: AnyCancellable?

	init() {
		subscription = SettingsStore.changed.sink { [weak self] _ in self?.objectWillChange.send() }
	}

	func bool(_ key: String) -> Binding<Bool> {
		Binding(
			get: { SettingsStore.value(key) as? Bool ?? false },
			set: { SettingsStore.set(key, $0) }
		)
	}

	func string(_ key: String) -> Binding<String> {
		Binding(
			get: { SettingsStore.value(key) as? String ?? "" },
			set: { SettingsStore.set(key, $0) }
		)
	}

	/// Keeps a typed number inside the setting's range before storing it.
	func number(_ key: String, _ spec: SettingSpec) -> Binding<Double> {
		Binding(
			get: { SettingsStore.value(key) as? Double ?? 0 },
			set: { value in
				var clamped = value
				if let min = spec.min { clamped = Swift.max(min, clamped) }
				if let max = spec.max { clamped = Swift.min(max, clamped) }
				SettingsStore.set(key, clamped)
			}
		)
	}
}

/// A grouped form, one row per setting, with each description under its label.
struct SettingsForm: View {
	@ObservedObject var model: SettingsModel

	var body: some View {
		Form {
			ForEach(SettingsStore.specs, id: \.key) { entry in
				row(entry.key, entry.value)
			}
		}
		.formStyle(.grouped)
		.frame(width: 480)
		.fixedSize(horizontal: false, vertical: true)
	}

	@ViewBuilder
	private func row(_ key: String, _ spec: SettingSpec) -> some View {
		switch spec.type {
		case "toggle":
			Toggle(isOn: model.bool(key)) { label(spec) }
		case "select":
			Picker(selection: model.string(key)) {
				ForEach(spec.options ?? [], id: \.value) { option in
					Text(option.label).tag(option.value)
				}
			} label: {
				label(spec)
			}
		case "number":
			NumberRow(value: model.number(key, spec), spec: spec) { label(spec) }
		default:
			TextField(text: model.string(key), prompt: Text(spec.placeholder ?? "")) { label(spec) }
		}
	}

	private func label(_ spec: SettingSpec) -> some View {
		VStack(alignment: .leading, spacing: 2) {
			Text(spec.label)
			if let description = spec.description {
				Text(description).font(.callout).foregroundStyle(.secondary)
			}
		}
	}
}

/// A slider when the setting has both a minimum and a maximum, else a field with a stepper.
struct NumberRow<Label: View>: View {
	@Binding var value: Double
	let spec: SettingSpec
	@ViewBuilder let label: () -> Label

	var body: some View {
		if let min = spec.min, let max = spec.max, min < max {
			LabeledContent {
				HStack {
					if let step = spec.step {
						Slider(value: $value, in: min...max, step: step)
					} else {
						Slider(value: $value, in: min...max)
					}
					Text(value, format: .number.precision(.fractionLength(0...2)))
						.monospacedDigit()
						.frame(minWidth: 36, alignment: .trailing)
				}
			} label: {
				label()
			}
		} else {
			LabeledContent {
				HStack {
					TextField("", value: $value, format: .number)
						.multilineTextAlignment(.trailing)
						.frame(width: 80)
					Stepper("", value: $value, step: spec.step ?? 1).labelsHidden()
				}
			} label: {
				label()
			}
		}
	}
}
