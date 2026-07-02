import Foundation

final class LocalCacheService {
  static let shared = LocalCacheService()
  private let directory: URL

  private init() {
    directory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
      .appending(path: "FitCommandCache", directoryHint: .isDirectory)
    try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
  }

  func save<T: Encodable>(_ value: T, key: String) {
    let url = directory.appending(path: "\(key).json")
    if let data = try? JSONEncoder().encode(value) {
      try? data.write(to: url, options: .atomic)
    }
  }

  func load<T: Decodable>(_ type: T.Type, key: String) -> T? {
    let url = directory.appending(path: "\(key).json")
    guard let data = try? Data(contentsOf: url) else { return nil }
    return try? JSONDecoder().decode(type, from: data)
  }

  func enqueue<T: Encodable>(_ value: T, queue: String) {
    let item = QueueItem(id: UUID(), createdAt: Date(), payload: try? JSONEncoder().encode(value))
    var items = load([QueueItem].self, key: queue) ?? []
    items.append(item)
    save(items, key: queue)
  }
}

struct QueueItem: Codable, Identifiable {
  let id: UUID
  let createdAt: Date
  let payload: Data?
}
