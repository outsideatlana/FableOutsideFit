import SwiftUI

struct FoodView: View {
  @State private var query = ""
  @State private var mealText = ""

  var body: some View {
    NavigationStack {
      Form {
        Section("Food Search") {
          TextField("Search branded foods", text: $query)
          Button("Search MyFitnessPal") {}
        }
        Section("Meal Parser") {
          TextField("2 eggs and toast", text: $mealText)
          Button("Estimate Meal") {}
        }
        Section("Nutrition") {
          NavigationLink("Nutrition Dashboard", destination: NutritionView())
        }
      }
      .navigationTitle("Food")
    }
  }
}

struct NutritionView: View {
  var body: some View {
    List {
      MetricTile(title: "Calories", value: "0", unit: "today", color: FCTheme.orange)
      MetricTile(title: "Macros", value: "0/0/0", unit: "protein/carbs/fat", color: FCTheme.accent)
      Text("Nutrition estimates are approximate and are not medical advice.")
        .font(.footnote)
        .foregroundStyle(.secondary)
    }
    .navigationTitle("Nutrition")
  }
}
