import Foundation
import Supabase

final class SupabaseService {
  static let shared = SupabaseService()

  let client = SupabaseClient(
    supabaseURL: AppConfig.supabaseURL,
    supabaseKey: AppConfig.supabaseAnonKey
  )

  private init() {}
}

@MainActor
final class SessionStore: ObservableObject {
  enum State {
    case checking
    case signedOut
    case signedIn
  }

  @Published var state: State = .checking
  @Published var errorMessage: String?

  func restore() async {
    do {
      _ = try await SupabaseService.shared.client.auth.session
      state = .signedIn
    } catch {
      state = .signedOut
    }
  }

  func signIn(email: String, password: String) async {
    do {
      _ = try await SupabaseService.shared.client.auth.signIn(email: email, password: password)
      errorMessage = nil
      state = .signedIn
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  func signUp(email: String, password: String) async {
    do {
      _ = try await SupabaseService.shared.client.auth.signUp(email: email, password: password)
      errorMessage = nil
      state = .signedIn
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  func signOut() async {
    try? await SupabaseService.shared.client.auth.signOut()
    state = .signedOut
  }
}
