import SwiftUI

struct WorkoutView: View {
  @State private var customExercise = ""
  @State private var targetReps = 100

  var body: some View {
    NavigationStack {
      Form {
        Section("Daily Goal") {
          TextField("Exercise", text: $customExercise)
          Stepper("Target reps: \(targetReps)", value: $targetReps, in: 1...1000)
          Button("Add Goal") {
            LocalCacheService.shared.enqueue(["exercise": customExercise, "target": "\(targetReps)"], queue: "queued-workouts")
          }
        }
        Section("Library and Plans") {
          NavigationLink("Exercise Library", destination: ExerciseLibraryView())
          NavigationLink("AI Workout Plan", destination: AIPlanView())
          NavigationLink("Muscle Analytics", destination: MuscleView())
          NavigationLink("Fitness Tools", destination: ToolsView())
        }
      }
      .navigationTitle("Workout")
    }
  }
}

struct GuidedWorkoutView: View {
  @State private var reps = 0
  @State private var set = 1
  @State private var restSeconds = 60

  var body: some View {
    VStack(spacing: 24) {
      Text("Manual Rep Counter").font(.title.bold())
      Text("\(reps)").font(.system(size: 96, weight: .black, design: .rounded))
      HStack {
        Button("-1") { reps = max(0, reps - 1) }
        Button("+1") { reps += 1 }
        Button("+5") { reps += 5 }
        Button("+10") { reps += 10 }
      }
      .buttonStyle(.borderedProminent)
      Stepper("Set \(set)", value: $set, in: 1...20)
      Stepper("Rest \(restSeconds)s", value: $restSeconds, in: 15...300, step: 15)
      Text("Stop if you feel sharp pain, dizziness, chest pain, or severe discomfort.")
        .font(.footnote)
        .foregroundStyle(.secondary)
    }
    .padding()
    .navigationTitle("Guided")
  }
}
