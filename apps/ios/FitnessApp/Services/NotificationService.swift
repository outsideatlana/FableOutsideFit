import Foundation
import UserNotifications

final class NotificationService {
  static let shared = NotificationService()
  private init() {}

  func requestPermission() async -> Bool {
    (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])) ?? false
  }

  func scheduleLocalReminder(id: String, title: String, body: String, hour: Int, minute: Int, weekdays: [Int]) {
    let content = UNMutableNotificationContent()
    content.title = title
    content.body = body
    content.sound = .default

    for weekday in weekdays {
      var date = DateComponents()
      date.weekday = weekday
      date.hour = hour
      date.minute = minute
      let trigger = UNCalendarNotificationTrigger(dateMatching: date, repeats: true)
      let request = UNNotificationRequest(identifier: "\(id)-\(weekday)", content: content, trigger: trigger)
      UNUserNotificationCenter.current().add(request)
    }
  }
}
