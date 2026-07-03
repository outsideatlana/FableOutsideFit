import SwiftUI

struct TodayView: View {
  @StateObject private var model = DashboardViewModel()

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(alignment: .leading, spacing: 16) {
          // Metric cards
          HStack(spacing: 12) {
            MetricTile(title: "Calories", value: "\(model.caloriesEaten)", unit: "eaten", color: FCTheme.orange)
            MetricTile(title: "Protein", value: "\(model.protein)", unit: "g", color: FCTheme.accent)
          }

          // Quick actions
          HStack(spacing: 12) {
            NavigationLink(destination: GuidedWorkoutView()) {
              QuickAction(label: "Start Workout", color: FCTheme.accent, tint: Color(hex: 0xEFF6FF))
            }
            NavigationLink(destination: HealthView()) {
              QuickAction(label: "Health Check-In", color: FCTheme.green, tint: Color(hex: 0xF0FDF4))
            }
          }

          // Workout goals
          VStack(alignment: .leading, spacing: 10) {
            Text("TODAY'S WORKOUT")
              .font(.caption.weight(.bold))
              .foregroundStyle(FCTheme.mute)
              .kerning(0.8)

            if model.workouts.isEmpty {
              VStack(spacing: 6) {
                Text("No goals yet")
                  .font(.subheadline.weight(.semibold))
                  .foregroundStyle(FCTheme.ink2)
                Text("Add a goal from Workout or generate an AI plan.")
                  .font(.footnote)
                  .foregroundStyle(FCTheme.mute)
                  .multilineTextAlignment(.center)
              }
              .frame(maxWidth: .infinity)
              .padding(.vertical, 20)
              .fcCard()
            } else {
              ForEach(model.workouts) { log in
                HStack {
                  Text(log.exerciseName)
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(FCTheme.ink)
                  Spacer()
                  Text(log.status.capitalized)
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(log.status == "completed" ? FCTheme.green : FCTheme.mute)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 4)
                    .background(log.status == "completed" ? Color(hex: 0xF0FDF4) : FCTheme.surface2)
                    .clipShape(Capsule())
                }
                .fcCard()
              }
            }
          }
        }
        .padding(16)
      }
      .background(FCTheme.background)
      .navigationTitle("Today")
      .task { await model.load() }
    }
  }
}

struct MetricTile: View {
  let title: String
  let value: String
  let unit: String
  var color: Color = FCTheme.accent

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      Text(title.uppercased())
        .font(.caption2.weight(.semibold))
        .foregroundStyle(FCTheme.mute)
        .kerning(0.6)
      Text(value)
        .font(.system(size: 28, weight: .heavy, design: .rounded))
        .foregroundStyle(color)
      Text(unit)
        .font(.caption)
        .foregroundStyle(FCTheme.mute)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .fcCard()
  }
}

struct QuickAction: View {
  let label: String
  let color: Color
  let tint: Color

  var body: some View {
    Text(label)
      .font(.footnote.weight(.bold))
      .foregroundStyle(color)
      .frame(maxWidth: .infinity)
      .padding(.vertical, 14)
      .background(tint)
      .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
      .overlay(
        RoundedRectangle(cornerRadius: 14, style: .continuous)
          .stroke(color.opacity(0.2), lineWidth: 1)
      )
  }
}
