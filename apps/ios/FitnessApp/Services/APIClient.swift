import Foundation

final class APIClient {
  static let shared = APIClient()
  private let decoder = JSONDecoder()

  private init() {
    decoder.keyDecodingStrategy = .convertFromSnakeCase
  }

  func request<T: Decodable>(_ path: String, as type: T.Type) async throws -> T {
    var request = URLRequest(url: AppConfig.apiBaseURL.appending(path: path))
    request.setValue("application/json", forHTTPHeaderField: "Accept")
    if let token = try? await SupabaseService.shared.client.auth.session.accessToken {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }
    let (data, response) = try await URLSession.shared.data(for: request)
    guard let http = response as? HTTPURLResponse, 200..<300 ~= http.statusCode else {
      throw URLError(.badServerResponse)
    }
    return try decoder.decode(T.self, from: data)
  }

  func post<T: Decodable, Body: Encodable>(_ path: String, body: Body, as type: T.Type) async throws -> T {
    var request = URLRequest(url: AppConfig.apiBaseURL.appending(path: path))
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    if let token = try? await SupabaseService.shared.client.auth.session.accessToken {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }
    request.httpBody = try JSONEncoder().encode(body)
    let (data, response) = try await URLSession.shared.data(for: request)
    guard let http = response as? HTTPURLResponse, 200..<300 ~= http.statusCode else {
      throw URLError(.badServerResponse)
    }
    return try decoder.decode(T.self, from: data)
  }
}
