import SwiftUI

struct BodyMeasurementsView: View {
  @State private var height = ""
  @State private var weight = ""
  @State private var neck = ""
  @State private var waist = ""
  @State private var hips = ""
  @State private var notes = ""
  @State private var isPublic = false

  private var bodyFatEstimate: Double? {
    guard
      let heightCm = Double(height), heightCm > 0,
      let neckCm = Double(neck), neckCm > 0,
      let waistCm = Double(waist), waistCm > neckCm
    else { return nil }

    let heightIn = heightCm / 2.54
    let neckIn = neckCm / 2.54
    let waistIn = waistCm / 2.54
    let estimate = 86.01 * log10(waistIn - neckIn) - 70.041 * log10(heightIn) + 36.76
    return (estimate * 10).rounded() / 10
  }

  var body: some View {
    Form {
      Section("Core Measurements") {
        TextField("Height (cm)", text: $height).keyboardType(.decimalPad)
        TextField("Weight (kg)", text: $weight).keyboardType(.decimalPad)
        TextField("Neck (cm)", text: $neck).keyboardType(.decimalPad)
        TextField("Waist (cm)", text: $waist).keyboardType(.decimalPad)
        TextField("Hips (cm)", text: $hips).keyboardType(.decimalPad)
      }

      Section("Body Fat Estimate") {
        if let bodyFatEstimate {
          LabeledContent("US Navy estimate", value: "\(bodyFatEstimate, specifier: "%.1f")%")
        } else {
          Text("Enter height, neck, and waist to estimate body fat.")
            .foregroundStyle(.secondary)
        }
        Toggle("Show estimate on public profile", isOn: $isPublic)
        Text("Public sharing stays off unless you turn it on for a saved result.")
          .font(.footnote)
          .foregroundStyle(.secondary)
      }

      Section("Notes") {
        TextField("Measurement context", text: $notes, axis: .vertical)
          .lineLimit(3...5)
      }

      Section("Guide") {
        Text("Neck: around the neck below the larynx.")
        Text("Waist: around the narrowest point or around the navel, depending on formula.")
        Text("Hips: widest point around hips/glutes.")
        Text("Biceps/thigh/calf: measure the midpoint or widest point consistently.")
      }

      Section {
        Button("Save Measurement") {}
      } footer: {
        Text("Body fat estimates from tape measurements are approximate and are not medical advice. Measurement technique, hydration, posture, and formula choice can affect results.")
      }
    }
    .navigationTitle("Body Measurements")
  }
}
