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
    ScrollView {
      VStack(spacing: 18) {
        // Rep counter card
        VStack(spacing: 14) {
          Text("REPS")
            .font(.caption2.weight(.semibold))
            .foregroundStyle(FCTheme.mute)
            .kerning(1)
          Text("\(reps)")
            .font(.system(size: 96, weight: .heavy, design: .rounded))
            .foregroundStyle(FCTheme.accent)
            .monospacedDigit()
            .contentShape(Rectangle())
            .onTapGesture { reps += 1 }

          HStack(spacing: 18) {
            Button { reps = max(0, reps - 1) } label: {
              Image(systemName: "minus")
                .font(.title3.weight(.bold))
                .frame(width: 52, height: 52)
                .background(Color(hex: 0xFEF2F2))
                .foregroundStyle(FCTheme.red)
                .clipShape(Circle())
            }
            Button { reps += 1 } label: {
              Image(systemName: "plus")
                .font(.system(size: 30, weight: .heavy))
                .frame(width: 84, height: 84)
                .background(FCTheme.accent)
                .foregroundStyle(.white)
                .clipShape(Circle())
                .shadow(color: FCTheme.accent.opacity(0.3), radius: 12, y: 8)
            }
            Button { reps = 0 } label: {
              Image(systemName: "arrow.counterclockwise")
                .font(.body.weight(.semibold))
                .frame(width: 52, height: 52)
                .background(FCTheme.surface2)
                .foregroundStyle(FCTheme.mute)
                .clipShape(Circle())
            }
          }

          HStack(spacing: 10) {
            ForEach([5, 10], id: \.self) { amount in
              Button("+\(amount)") { reps += amount }
                .font(.subheadline.weight(.bold))
                .padding(.horizontal, 20)
                .padding(.vertical, 9)
                .background(Color(hex: 0xEFF6FF))
                .foregroundStyle(FCTheme.accent)
                .clipShape(Capsule())
            }
          }
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 20)
        .fcCard()

        // Set + rest controls
        VStack(spacing: 6) {
          Stepper("Set \(set)", value: $set, in: 1...20)
            .font(.subheadline.weight(.semibold))
          Divider()
          Stepper("Rest \(restSeconds)s", value: $restSeconds, in: 15...300, step: 15)
            .font(.subheadline.weight(.semibold))
        }
        .fcCard()

        Button {
          set = min(20, set + 1)
          reps = 0
        } label: {
          Text("Complete Set")
            .font(.subheadline.weight(.bold))
            .frame(maxWidth: .infinity)
            .padding(.vertical, 14)
            .background(FCTheme.accent)
            .foregroundStyle(.white)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        }

        Text("Stop if you feel sharp pain, dizziness, chest pain, or severe discomfort.")
          .font(.footnote)
          .foregroundStyle(FCTheme.mute)
          .multilineTextAlignment(.center)
      }
      .padding(16)
    }
    .background(FCTheme.background)
    .navigationTitle("Rep Counter")
  }
}
