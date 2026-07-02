import Foundation

struct Profile: Codable, Identifiable {
  let id: UUID
  var email: String?
  var displayName: String?
  var age: Int?
  var gender: String?
  var heightCm: Double?
  var weightKg: Double?
  var fitnessGoal: String?
  var fitnessGoals: [String]?
  var primaryFitnessGoal: String?
  var fitnessLevel: String?
}

struct BodyMeasurement: Codable, Identifiable {
  let id: UUID
  var date: String
  var unitSystem: String
  var heightCm: Double?
  var weightKg: Double?
  var neckCm: Double?
  var waistCm: Double?
  var hipsCm: Double?
  var notes: String?
}

struct BodyFatResult: Codable, Identifiable {
  let id: UUID
  var date: String
  var formula: String
  var bodyFatPct: Double?
  var isPublic: Bool
}

struct PublicProfile: Codable, Identifiable {
  let id: UUID
  var slug: String
  var displayName: String
  var bio: String?
  var isPublic: Bool
  var showGoals: Bool
  var showStrengthResults: Bool
  var showBodyFatResult: Bool
}

struct StrengthResult: Codable, Identifiable {
  let id: UUID
  var resultType: String
  var exerciseName: String?
  var isPublic: Bool
}

struct Exercise: Codable, Identifiable, Hashable {
  var id: String { exerciseId }
  let exerciseId: String
  var name: String
  var imageUrl: URL?
  var videoUrl: URL?
  var targetMuscles: [String]
  var secondaryMuscles: [String]
  var instructions: [String]
}

struct WorkoutLog: Codable, Identifiable {
  let id: UUID
  var date: String
  var exerciseName: String
  var completedReps: Int?
  var completedSets: Int?
  var completedDistance: Double?
  var status: String
}

struct MealLog: Codable, Identifiable {
  let id: UUID
  var date: String
  var mealType: String
  var foodName: String
  var calories: Double
  var proteinG: Double
  var carbsG: Double
  var fatG: Double
}

struct HealthLog: Codable, Identifiable {
  let id: UUID
  var date: String
  var weightKg: Double?
  var sleepHours: Double?
  var waterMl: Int?
  var mood: String?
}

struct AiWorkoutPlan: Codable {
  var name: String
  var days: [AiPlanDay]
}

struct AiPlanDay: Codable, Identifiable {
  var id: String { day }
  var day: String
  var focus: String?
  var exercises: [AiPlanExercise]
}

struct AiPlanExercise: Codable, Identifiable {
  var id: String { name }
  var name: String
  var sets: Int?
  var reps: String?
  var rest: String?
}
