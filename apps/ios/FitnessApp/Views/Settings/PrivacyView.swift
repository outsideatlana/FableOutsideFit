import SwiftUI

struct PrivacyView: View {
  @State private var publicProfileEnabled = false
  @State private var showGoals = true
  @State private var showStrengthResults = false
  @State private var showBodyFatResult = false
  @State private var showAchievements = true

  var body: some View {
    Form {
      Section("Public Profile") {
        Toggle("Public profile", isOn: $publicProfileEnabled)
        Toggle("Show goals", isOn: $showGoals)
        Toggle("Show achievements", isOn: $showAchievements)
      } footer: {
        Text("Public profile visibility is off by default. Only explicitly public saved results can appear.")
      }

      Section("Sensitive Results") {
        Toggle("Show public strength results", isOn: $showStrengthResults)
        Toggle("Show public body fat result", isOn: $showBodyFatResult)
      } footer: {
        Text("Body measurements and imported health data are never public by default.")
      }

      Section("Delete Controls") {
        Button("Delete Public Profile", role: .destructive) {}
        Button("Delete Body Measurement Data", role: .destructive) {}
      }
    }
    .navigationTitle("Privacy")
  }
}
