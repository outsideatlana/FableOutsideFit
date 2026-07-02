import Foundation

enum AppConfig {
  static var supabaseURL: URL { url("SUPABASE_URL") }
  static var supabaseAnonKey: String { string("SUPABASE_ANON_KEY") }
  static var apiBaseURL: URL { url("API_BASE_URL") }

  private static let values: [String: Any] = {
    let url = Bundle.main.url(forResource: "Config", withExtension: "plist")
      ?? Bundle.main.url(forResource: "Config.example", withExtension: "plist")
    guard let url,
          let data = try? Data(contentsOf: url),
          let object = try? PropertyListSerialization.propertyList(from: data, format: nil),
          let dictionary = object as? [String: Any] else {
      return [:]
    }
    return dictionary
  }()

  private static func string(_ key: String) -> String {
    values[key] as? String ?? ""
  }

  private static func url(_ key: String) -> URL {
    URL(string: string(key)) ?? URL(string: "https://example.com")!
  }
}
