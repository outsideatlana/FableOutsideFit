import SwiftUI

struct SettingsView: View {
  @EnvironmentObject private var session: SessionStore
  @State private var notificationsAllowed = false

  var body: some View {
    NavigationStack {
      Form {
        Section("Profile") {
          NavigationLink("Profile Setup", destination: ProfileSetupView())
          NavigationLink("Body Measurements", destination: BodyMeasurementsView())
          NavigationLink("Privacy", destination: PrivacyView())
          NavigationLink("Public Profile", destination: PublicProfileView())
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
  @State private var selectedGoals = Set(["general_fitness"])
  @State private var primaryGoal = "general_fitness"

  private let goals = [
    ("Build muscle", "muscle_gain"),
    ("Lose fat", "fat_loss"),
    ("Increase strength", "strength"),
    ("Improve endurance", "endurance"),
    ("Improve mobility", "mobility"),
    ("General fitness", "general_fitness"),
    ("Improve consistency", "consistency"),
    ("Improve nutrition", "nutrition")
  ]

  var body: some View {
    Form {
      TextField("Display name", text: $name)
      TextField("Age", text: $age).keyboardType(.numberPad)
      Section("Goals") {
        ForEach(goals, id: \.1) { label, value in
          Toggle(label, isOn: Binding(
            get: { selectedGoals.contains(value) },
            set: { isSelected in
              if isSelected {
                if selectedGoals.count < 4 { selectedGoals.insert(value) }
              } else {
                if selectedGoals.count > 1 { selectedGoals.remove(value) }
                if primaryGoal == value { primaryGoal = selectedGoals.first ?? "general_fitness" }
              }
            }
          ))
        }
        Picker("Primary goal", selection: $primaryGoal) {
          ForEach(Array(selectedGoals).sorted(), id: \.self) { value in
            Text(goals.first { $0.1 == value }?.0 ?? value).tag(value)
          }
        }
        Text("You can choose up to 4 goals.")
          .font(.footnote)
          .foregroundStyle(.secondary)
      }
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
  @State private var showOnPublicProfile = false

  var body: some View {
    Form {
      Section("One Rep Max") {
        Slider(value: $weight, in: 5...600, step: 5) { Text("Weight") }
        Stepper("Reps: \(reps)", value: $reps, in: 1...20)
        Text("Estimated 1RM: \(Int(weight * (1 + Double(reps) / 30)))")
        Toggle("Show on public profile", isOn: $showOnPublicProfile)
        Button("Save Result") {}
          .disabled(true)
        Text("Saving strength results from iOS will use the Supabase sync path after mobile writes are connected.")
          .font(.footnote)
          .foregroundStyle(.secondary)
      }
      Section("Other Tools") {
        Text("Strength score, heart rate zones, and pace calculators use the shared web API when configured.")
      }
    }
    .navigationTitle("Tools")
  }
}
