import SwiftUI

struct TodayView: View {
  @StateObject private var model = DashboardViewModel()

  var body: some View {
    NavigationStack {
      List {
        Section("Command Center") {
          HStack {
            MetricTile(title: "Calories", value: "\(model.caloriesEaten)", unit: "eaten")
            MetricTile(title: "Protein", value: "\(model.protein)", unit: "g")
          }
        }
        Section("Workout Goals") {
          if model.workouts.isEmpty {
            ContentUnavailableView("No goals yet", systemImage: "plus.circle", description: Text("Add a goal from Workout or generate an AI plan."))
          } else {
            ForEach(model.workouts) { log in
              HStack {
                Text(log.exerciseName)
                Spacer()
                Text(log.status.capitalized).foregroundStyle(.secondary)
              }
            }
          }
        }
        NavigationLink("Start Guided Workout", destination: GuidedWorkoutView())
        NavigationLink("Health Check-In", destination: HealthView())
      }
      .navigationTitle("Today")
      .task { await model.load() }
    }
  }
}

struct MetricTile: View {
  let title: String
  let value: String
  let unit: String

  var body: some View {
    VStack(alignment: .leading) {
      Text(title).font(.caption).foregroundStyle(.secondary)
      Text(value).font(.largeTitle.bold())
      Text(unit).font(.caption2).foregroundStyle(.secondary)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}
