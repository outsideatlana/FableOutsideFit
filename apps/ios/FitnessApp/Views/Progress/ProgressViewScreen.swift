import SwiftUI
import Charts

struct ProgressViewScreen: View {
  private let sample = [
    ("Mon", 20), ("Tue", 40), ("Wed", 15), ("Thu", 55), ("Fri", 80)
  ]

  var body: some View {
    NavigationStack {
      List {
        Section("Reps") {
          Chart(sample, id: \.0) { point in
            BarMark(x: .value("Day", point.0), y: .value("Reps", point.1))
              .foregroundStyle(FCTheme.purple)
              .cornerRadius(3)
          }
          .frame(height: 180)
        }
        Section("Health") {
          NavigationLink("Health Log", destination: HealthView())
        }
      }
      .navigationTitle("Progress")
    }
  }
}

struct HealthView: View {
  @State private var weight = ""
  @State private var sleep = ""
  @State private var water = ""
  @State private var mood = ""

  var body: some View {
    Form {
      TextField("Weight", text: $weight).keyboardType(.decimalPad)
      TextField("Sleep hours", text: $sleep).keyboardType(.decimalPad)
      TextField("Water ml", text: $water).keyboardType(.numberPad)
      TextField("Mood", text: $mood)
      Button("Save Health Log") {
        LocalCacheService.shared.enqueue(["weight": weight, "sleep": sleep, "water": water, "mood": mood], queue: "queued-health")
      }
    }
    .navigationTitle("Health")
  }
}
