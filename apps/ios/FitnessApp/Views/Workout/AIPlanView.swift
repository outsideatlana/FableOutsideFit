import SwiftUI

struct AIPlanView: View {
  @State private var selectedGoals = Set(["muscle_gain"])
  @State private var primaryGoal = "muscle_gain"
  @State private var days = 4
  @State private var equipment = "dumbbells"
  @State private var plan: AiWorkoutPlan?

  private let goals = [
    ("Build muscle", "muscle_gain"),
    ("Lose fat", "fat_loss"),
    ("Increase strength", "strength"),
    ("Improve endurance", "endurance"),
    ("Improve mobility", "mobility"),
    ("General fitness", "general_fitness")
  ]

  var body: some View {
    Form {
      Section("Plan Inputs") {
        Picker("Primary goal", selection: $primaryGoal) {
          ForEach(Array(selectedGoals).sorted(), id: \.self) { value in
            Text(goals.first { $0.1 == value }?.0 ?? value).tag(value)
          }
        }
        Stepper("Days per week: \(days)", value: $days, in: 2...6)
        TextField("Equipment", text: $equipment)
        Button("Generate Plan") { Task { await generate() } }
      }
      Section("Selected Goals") {
        ForEach(goals, id: \.1) { label, value in
          Toggle(label, isOn: Binding(
            get: { selectedGoals.contains(value) },
            set: { isSelected in
              if isSelected {
                if selectedGoals.count < 4 { selectedGoals.insert(value) }
              } else {
                if selectedGoals.count > 1 { selectedGoals.remove(value) }
                if primaryGoal == value { primaryGoal = selectedGoals.first ?? "muscle_gain" }
              }
            }
          ))
        }
        Text("AI plans use your primary goal. Coaching can consider all selected goals.")
          .font(.footnote)
          .foregroundStyle(.secondary)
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
    if let response = try? await APIClient.shared.post("/api/fitengine/workout-plan", body: Body(goal: primaryGoal, equipment: equipment, daysPerWeek: days), as: Response.self) {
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
