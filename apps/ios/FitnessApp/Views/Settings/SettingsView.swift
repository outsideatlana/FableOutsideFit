import SwiftUI

struct SettingsView: View {
  @EnvironmentObject private var session: SessionStore
  @State private var notificationsAllowed = false

  var body: some View {
    NavigationStack {
      Form {
        Section("Profile") {
          NavigationLink("Profile Setup", destination: ProfileSetupView())
          Picker("Units", selection: .constant("imperial")) {
            Text("Imperial").tag("imperial")
            Text("Metric").tag("metric")
          }
        }
        Section("Reminders") {
          Toggle("Local reminders enabled", isOn: $notificationsAllowed)
          Button("Request Notification Permission") {
            Task { notificationsAllowed = await NotificationService.shared.requestPermission() }
          }
        }
        Section("Account") {
          Button("Logout", role: .destructive) { Task { await session.signOut() } }
        }
      }
      .navigationTitle("Settings")
    }
  }
}

struct ProfileSetupView: View {
  @State private var name = ""
  @State private var age = ""
  @State private var goal = "general_fitness"

  var body: some View {
    Form {
      TextField("Display name", text: $name)
      TextField("Age", text: $age).keyboardType(.numberPad)
      TextField("Goal", text: $goal)
      Text("BMI, calories, and fitness metrics are estimates and not medical advice.")
        .font(.footnote)
        .foregroundStyle(.secondary)
      Button("Save Profile") {}
    }
    .navigationTitle("Profile")
  }
}

struct ToolsView: View {
  @State private var weight = 135.0
  @State private var reps = 5

  var body: some View {
    Form {
      Section("One Rep Max") {
        Slider(value: $weight, in: 5...600, step: 5) { Text("Weight") }
        Stepper("Reps: \(reps)", value: $reps, in: 1...20)
        Text("Estimated 1RM: \(Int(weight * (1 + Double(reps) / 30)))")
      }
      Section("Other Tools") {
        Text("Strength score, heart rate zones, and pace calculators use the shared web API when configured.")
      }
    }
    .navigationTitle("Tools")
  }
}
