import SwiftUI

struct PublicProfileView: View {
  @State private var displayName = ""
  @State private var slug = ""
  @State private var bio = ""
  @State private var isPublic = false

  var body: some View {
    Form {
      Section("Profile") {
        TextField("Display name", text: $displayName)
        TextField("Public slug", text: $slug)
          .textInputAutocapitalization(.never)
          .autocorrectionDisabled()
        TextField("Bio", text: $bio, axis: .vertical)
          .lineLimit(3...5)
        Toggle("Make profile public", isOn: $isPublic)
      } footer: {
        Text("Your profile page is private until public visibility is enabled.")
      }

      Section("Preview") {
        LabeledContent("Display name", value: displayName.isEmpty ? "Athlete" : displayName)
        LabeledContent("URL", value: slug.isEmpty ? "/u/athlete" : "/u/\(slug)")
        LabeledContent("Status", value: isPublic ? "Public" : "Private")
      }

      Section {
        Button("Save Public Profile") {}
      }
    }
    .navigationTitle("Public Profile")
  }
}
