import Foundation

@MainActor
final class DashboardViewModel: ObservableObject {
  @Published var workouts: [WorkoutLog] = []
  @Published var meals: [MealLog] = []
  @Published var health: HealthLog?
  @Published var isLoading = false

  func load() async {
    isLoading = true
    defer { isLoading = false }
    workouts = LocalCacheService.shared.load([WorkoutLog].self, key: "workouts") ?? []
    meals = LocalCacheService.shared.load([MealLog].self, key: "meals") ?? []
  }

  var caloriesEaten: Int {
    Int(meals.reduce(0) { $0 + $1.calories })
  }

  var protein: Int {
    Int(meals.reduce(0) { $0 + $1.proteinG })
  }
}
