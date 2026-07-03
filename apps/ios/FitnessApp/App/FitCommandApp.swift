import SwiftUI

@main
struct FitCommandApp: App {
  @StateObject private var session = SessionStore()

  var body: some Scene {
    WindowGroup {
      RootView()
        .environmentObject(session)
        .task { await session.restore() }
    }
  }
}

struct RootView: View {
  @EnvironmentObject private var session: SessionStore

  var body: some View {
    Group {
      switch session.state {
      case .checking:
        ProgressView("Checking session")
      case .signedOut:
        LoginView()
      case .signedIn:
        MainTabView()
      }
    }
    .preferredColorScheme(.light)
    .tint(FCTheme.accent)
  }
}
