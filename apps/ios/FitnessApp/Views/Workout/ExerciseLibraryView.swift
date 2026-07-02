import SwiftUI

struct ExerciseLibraryView: View {
  @State private var query = ""
  @State private var exercises: [Exercise] = []
  @State private var error: String?

  var body: some View {
    List {
      if let error { Text(error).foregroundStyle(.red) }
      ForEach(exercises) { exercise in
        NavigationLink(exercise.name, destination: ExerciseDetailView(exercise: exercise))
      }
    }
    .searchable(text: $query)
    .navigationTitle("Library")
    .onSubmit(of: .search) { Task { await search() } }
  }

  private func search() async {
    do {
      struct Response: Decodable { let exercises: [Exercise] }
      let response = try await APIClient.shared.request("/api/exercises/search?q=\(query.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? query)", as: Response.self)
      exercises = response.exercises
      LocalCacheService.shared.save(exercises, key: "exercise-search")
    } catch {
      exercises = LocalCacheService.shared.load([Exercise].self, key: "exercise-search") ?? []
      self.error = "Showing cached exercises. Connect and try again for fresh results."
    }
  }
}

struct ExerciseDetailView: View {
  let exercise: Exercise

  var body: some View {
    List {
      Section("Muscles") {
        Text((exercise.targetMuscles + exercise.secondaryMuscles).joined(separator: ", "))
      }
      Section("Instructions") {
        ForEach(exercise.instructions, id: \.self) { Text($0) }
      }
      Button("Add to Routine") {}
    }
    .navigationTitle(exercise.name)
  }
}
