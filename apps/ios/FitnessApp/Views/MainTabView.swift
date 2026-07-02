import SwiftUI

struct MainTabView: View {
  var body: some View {
    TabView {
      TodayView()
        .tabItem { Label("Today", systemImage: "bolt.circle.fill") }
      WorkoutView()
        .tabItem { Label("Workout", systemImage: "figure.strengthtraining.traditional") }
      FoodView()
        .tabItem { Label("Food", systemImage: "fork.knife") }
      ProgressViewScreen()
        .tabItem { Label("Progress", systemImage: "chart.xyaxis.line") }
      SettingsView()
        .tabItem { Label("Settings", systemImage: "gearshape.fill") }
    }
  }
}
