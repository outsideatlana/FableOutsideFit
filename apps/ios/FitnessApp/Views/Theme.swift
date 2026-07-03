import SwiftUI

// FitCommand design tokens — clean, bright health-app palette from the Claude design project.
enum FCTheme {
  static let accent = Color(hex: 0x2563EB)      // primary blue
  static let teal = Color(hex: 0x14B8A6)
  static let green = Color(hex: 0x22C55E)
  static let purple = Color(hex: 0x8B5CF6)
  static let orange = Color(hex: 0xF97316)
  static let amber = Color(hex: 0xF59E0B)
  static let red = Color(hex: 0xEF4444)

  static let background = Color(hex: 0xF7F8FA)  // main page background
  static let surface = Color.white              // card background
  static let surface2 = Color(hex: 0xF1F4F6)    // secondary surface / bar tracks
  static let border = Color(hex: 0xE4E7EB)

  static let ink = Color(hex: 0x111827)         // primary text
  static let ink2 = Color(hex: 0x4B5563)        // secondary text
  static let mute = Color(hex: 0x6B7280)        // muted text
}

extension Color {
  init(hex: UInt32) {
    self.init(
      .sRGB,
      red: Double((hex >> 16) & 0xFF) / 255,
      green: Double((hex >> 8) & 0xFF) / 255,
      blue: Double(hex & 0xFF) / 255,
      opacity: 1
    )
  }
}

// White card with light border, soft shadow, and rounded corners.
struct FCCard: ViewModifier {
  func body(content: Content) -> some View {
    content
      .padding(16)
      .background(FCTheme.surface)
      .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
      .overlay(
        RoundedRectangle(cornerRadius: 18, style: .continuous)
          .stroke(FCTheme.border, lineWidth: 1)
      )
      .shadow(color: Color.black.opacity(0.04), radius: 3, y: 1)
  }
}

extension View {
  func fcCard() -> some View { modifier(FCCard()) }
}

// Slim rounded progress bar on a light track.
struct FCProgressBar: View {
  var progress: Double // 0...1
  var color: Color = FCTheme.accent
  var height: CGFloat = 7

  var body: some View {
    GeometryReader { geo in
      ZStack(alignment: .leading) {
        Capsule().fill(FCTheme.surface2)
        Capsule()
          .fill(color)
          .frame(width: max(0, min(1, progress)) * geo.size.width)
      }
    }
    .frame(height: height)
  }
}
