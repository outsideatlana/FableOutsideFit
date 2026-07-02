import SwiftUI

struct LoginView: View {
  @EnvironmentObject private var session: SessionStore
  @State private var email = ""
  @State private var password = ""
  @State private var isSignup = false

  var body: some View {
    NavigationStack {
      Form {
        Section("FitCommand") {
          TextField("Email", text: $email)
            .textInputAutocapitalization(.never)
            .keyboardType(.emailAddress)
          SecureField("Password", text: $password)
        }
        if let message = session.errorMessage {
          Text(message).foregroundStyle(.red)
        }
        Button(isSignup ? "Create Account" : "Sign In") {
          Task {
            if isSignup {
              await session.signUp(email: email, password: password)
            } else {
              await session.signIn(email: email, password: password)
            }
          }
        }
        Button(isSignup ? "Already have an account?" : "Create an account") {
          isSignup.toggle()
        }
      }
      .navigationTitle(isSignup ? "Sign Up" : "Login")
    }
  }
}
