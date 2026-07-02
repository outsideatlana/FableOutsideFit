import SwiftUI

struct AIPlanView: View {
  @State private var goal = "muscle_gain"
  @State private var days = 4
  @State private var equipment = "dumbbells"
  @State private var plan: AiWorkoutPlan?

  var body: some View {
    Form {
      Section("Plan Inputs") {
        TextField("Goal", text: $goal)
        Stepper("Days per week: \(days)", value: $days, in: 2...6)
        TextField("Equipment", text: $equipment)
        Button("Generate Plan") { Task { await generate() } }
      }
      if let plan {
        Section(plan.name) {
          ForEach(plan.days) { day in
            VStack(alignment: .leading) {
              Text(day.day).font(.headline)
              ForEach(day.exercises) { Text($0.name) }
            }
          }
        }
      }
    }
    .navigationTitle("AI Plan")
  }

  private func generate() async {
    struct Body: Encodable {
      let age = 30
      let gender = "male"
      let weightKg = 80
      let goal: String
      let fitnessLevel = "intermediate"
      let equipment: String
      let daysPerWeek: Int
    }
    struct Response: Decodable { let plan: AiWorkoutPlan }
    if let response = try? await APIClient.shared.post("/api/fitengine/workout-plan", body: Body(goal: goal, equipment: equipment, daysPerWeek: days), as: Response.self) {
      plan = response.plan
    }
  }
}

struct MuscleView: View {
  var body: some View {
    List {
      Text("Weekly muscle heatmaps load from the web API when configured.")
      Text("Undertrained and overtrained groups are calculated from logged sets.")
    }
    .navigationTitle("Muscles")
  }
}
