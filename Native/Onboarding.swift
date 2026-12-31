import SwiftUI
#if os(macOS)
import AppKit
#endif
#if os(iOS)
import UIKit
#endif

struct RevealText: View {
    let text: String
    var size: CGFloat = 40
    @State private var shown = 0

    var body: some View {
        let chars = Array(text)
        HStack(spacing: 0) {
            ForEach(0..<chars.count, id: \.self) { i in
                Text(String(chars[i]))
                    .font(WX.sans(size, .light))
                    .tracking(0.5)
                    .foregroundStyle(Color.white.opacity(0.95))
                    .opacity(i < shown ? 1 : 0)
                    .offset(y: i < shown ? 0 : 12)
                    .blur(radius: i < shown ? 0 : 9)
                    .scaleEffect(i < shown ? 1 : 0.92)
            }
        }
        .animation(.spring(response: 0.5, dampingFraction: 0.72), value: shown)
        .onAppear {
            shown = 0
            Task {
                for i in 0...chars.count {
                    shown = i
                    try? await Task.sleep(nanoseconds: 58_000_000)
                }
            }
        }
    }
}

struct OnboardingView: View {
    @ObservedObject var wixis: WiXis
    let done: () -> Void

    @State private var step = 0
    @State private var name = ""
    @State private var age = ""
    @State private var personality = "neutro"
    @State private var custom = ""
    @State private var assistant = "WiXis"
    @State private var errorText = ""
    @State private var shakes: CGFloat = 0
    @State private var flash = 0
    @State private var leaving = false
    @FocusState private var typing: Bool

    private let total = 6

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            AmbientBackground(mood: step == 3 ? "listening" : "idle")
            VStack(spacing: 0) {
                progress
                ZStack {
                    screen
                        .id(step)
                        .transition(.asymmetric(
                            insertion: .offset(x: 60).combined(with: .opacity).combined(with: .scale(scale: 0.98)),
                            removal: .offset(x: -60).combined(with: .opacity)))
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                controls
            }
            .opacity(leaving ? 0 : 1)
            .scaleEffect(leaving ? 1.03 : 1)
        }
        .animation(Anim.rise, value: step)
        .animation(Anim.panel, value: leaving)
    }

    private var progress: some View {
        HStack(spacing: 5) {
            ForEach(0..<total, id: \.self) { i in
                ZStack(alignment: .leading) {
                    Capsule()
                        .fill(Color.white.opacity(i <= step ? 0.10 : 0.10))
                        .frame(width: i == step ? 30 : 10, height: 1.6)
                    Capsule()
                        .fill(Color.white.opacity(i <= step ? 0.85 : 0.0))
                        .frame(width: i < step ? (i == step ? 30 : 10) : (i == step ? 30 : 0), height: 1.6)
                        .animation(.spring(response: 0.45, dampingFraction: 0.8), value: step)
                }
                .frame(width: i == step ? 30 : 10, height: 1.6)
                .animation(.spring(response: 0.45, dampingFraction: 0.8), value: step)
            }
        }
        .padding(.top, 26)
    }

    @ViewBuilder private var screen: some View {
        switch step {
        case 0:
            VStack(spacing: 26) {
                EyesView(state: "excited", flashCount: flash)
                    .frame(width: 380, height: 176)
                    .staggered(0.0, y: 16)
                RevealText(text: "Bienvenido a WiXis")
                Text("vivo en tu mac. miro, hablo y hago cosas por ti,\nsiempre con tu permiso.")
                    .font(WX.mono(11.5))
                    .foregroundStyle(Color.white.opacity(0.32))
                    .multilineTextAlignment(.center)
                    .lineSpacing(4)
                    .frame(maxWidth: 420)
                    .staggered(0.55, y: 12)
            }
        case 1:
            field(title: "¿cómo te llamas?", placeholder: "tu nombre", value: $name, eyes: "listening")
        case 2:
            VStack(spacing: 22) {
                header("¿cuántos años tienes?", eyes: "surprised")
                CapsuleField(focused: typing) {
                    TextField("edad", text: $age)
                        .textFieldStyle(.plain)
                        .font(WX.mono(16, .medium))
                        .tracking(2)
                        .multilineTextAlignment(.center)
                        .foregroundStyle(Color.white.opacity(0.92))
                        .focused($typing)
                }
                .frame(width: 190)
                .modifier(Shake(animatableData: shakes))
                .staggered(0.08, y: 10)
                if !errorText.isEmpty {
                    Text(errorText)
                        .font(WX.mono(10))
                        .foregroundStyle(Color.white.opacity(0.5))
                        .transition(.opacity.combined(with: .offset(y: -6)))
                }
            }
            .animation(Anim.fade, value: errorText)
        case 3:
            VStack(spacing: 20) {
                header("entra con tu cuenta", eyes: "idle")
                Text("wixis va con cuenta de google.\nsin cuenta no hay servidor ni mac conectado.")
                    .font(WX.mono(11))
                    .foregroundStyle(Color.white.opacity(0.30))
                    .multilineTextAlignment(.center)
                    .lineSpacing(4)
                    .frame(maxWidth: 380)
                    .staggered(0.08, y: 10)
                Button {
                    openURL("http://127.0.0.1:8791/api/google/login")
                    pollGoogle()
                } label: {
                    Text("continuar con google")
                        .font(WX.mono(11.5, .medium))
                        .tracking(1.6)
                        .frame(maxWidth: 300)
                        .padding(.vertical, 14)
                        .background(Capsule().fill(Color.white.opacity(0.92)))
                        .foregroundStyle(Color.black)
                }
                .pressable()
                .hoverLift(1.03, lift: -1)
                .staggered(0.14, y: 12)
                if let email = wixis.config.google_email, !email.isEmpty {
                    Text(email)
                        .font(WX.mono(10.5))
                        .foregroundStyle(Color.white.opacity(0.6))
                        .transition(.scale(scale: 0.85).combined(with: .opacity))
                }
            }
            .animation(.spring(response: 0.4, dampingFraction: 0.8), value: wixis.config.google_email)
        case 4:
            VStack(spacing: 22) {
                header("¿cómo quieres que sea?", eyes: "curious")
                HStack(spacing: 10) {
                    ForEach(Array(["neutro", "animado", "serio"].enumerated()), id: \.element) { i, p in
                        Button {
                            withAnimation(.spring(response: 0.32, dampingFraction: 0.62)) { personality = p }
                        } label: {
                            Text(p)
                                .font(WX.mono(11, .medium))
                                .tracking(1.2)
                                .padding(.horizontal, 20).padding(.vertical, 11)
                                .background(Capsule().fill(Color.white.opacity(personality == p ? 0.92 : 0.05)))
                                .overlay(Capsule().strokeBorder(Color.white.opacity(0.10), lineWidth: 1))
                                .foregroundStyle(personality == p ? Color.black : Color.white.opacity(0.7))
                                .scaleEffect(personality == p ? 1.04 : 1)
                        }
                        .pressable(scale: 0.94)
                        .hoverLift(1.04, lift: -1)
                        .staggered(0.08 + Double(i) * 0.05, y: 10)
                    }
                }
                CapsuleField {
                    TextField("o descríbelo tú", text: $custom)
                        .textFieldStyle(.plain)
                        .font(WX.mono(11.5))
                        .multilineTextAlignment(.center)
                        .foregroundStyle(Color.white.opacity(0.9))
                }
                .frame(width: 300)
                .staggered(0.24, y: 10)
            }
        default:
            field(title: "ponle nombre", placeholder: "WiXis", value: $assistant, eyes: "happy")
        }
    }

    private func header(_ title: String, eyes: String) -> some View {
        VStack(spacing: 18) {
            EyesView(state: eyes, flashCount: flash)
                .frame(width: 220, height: 108)
                .staggered(0.0, y: 14)
            Text(title)
                .font(WX.sans(28, .light))
                .foregroundStyle(Color.white.opacity(0.95))
                .staggered(0.06, y: 12)
        }
    }

    private func field(title: String, placeholder: String, value: Binding<String>, eyes: String) -> some View {
        VStack(spacing: 22) {
            header(title, eyes: eyes)
            CapsuleField(focused: typing) {
                TextField(placeholder, text: value)
                    .textFieldStyle(.plain)
                    .font(WX.mono(14, .medium))
                    .tracking(1.4)
                    .multilineTextAlignment(.center)
                    .foregroundStyle(Color.white.opacity(0.92))
                    .focused($typing)
            }
            .frame(width: 300)
            .staggered(0.12, y: 12)
        }
    }

    private var controls: some View {
        HStack {
            if step > 0 {
                Button("atrás") { goBack() }
                    .pressable(scale: 0.92)
                    .font(WX.mono(10.5))
                    .tracking(1.4)
                    .foregroundStyle(Color.white.opacity(0.34))
                    .transition(.opacity.combined(with: .offset(x: -8)))
            }
            Spacer()
            if step < total - 1 {
                Button(action: advance) {
                    Text("continuar")
                        .font(WX.mono(11.5, .medium))
                        .tracking(1.6)
                        .padding(.horizontal, 26).padding(.vertical, 13)
                        .background(Capsule().fill(Color.white.opacity(canAdvance ? 0.92 : 0.06)))
                        .overlay(Capsule().strokeBorder(Color.white.opacity(0.10), lineWidth: 1))
                        .foregroundStyle(canAdvance ? Color.black : Color.white.opacity(0.3))
                }
                .pressable()
                .hoverLift(canAdvance ? 1.03 : 1.0, lift: canAdvance ? -1 : 0)
                .disabled(!canAdvance)
                .animation(.spring(response: 0.35, dampingFraction: 0.7), value: canAdvance)
            } else {
                Button(action: finish) {
                    Text("iniciar sesión")
                        .font(WX.mono(11.5, .medium))
                        .tracking(1.6)
                        .padding(.horizontal, 26).padding(.vertical, 13)
                        .background(Capsule().fill(Color.white.opacity(0.92)))
                        .foregroundStyle(Color.black)
                }
                .pressable()
                .hoverLift(1.03, lift: -1)
            }
        }
        // La botonera vive en la misma columna que el texto: antes el "continuar"
        // colgaba de la esquina de la ventana y no componia con el bloque.
        .frame(maxWidth: 460)
        .frame(maxWidth: .infinity)
        .padding(.horizontal, 34)
        .padding(.bottom, 34)
        .animation(Anim.rise, value: step)
    }

    private var canAdvance: Bool {
        switch step {
        case 1: return !name.trimmingCharacters(in: .whitespaces).isEmpty
        case 2: return (Int(age) ?? 0) >= 18
        case 3: return !(wixis.config.google_email ?? "").isEmpty
        default: return true
        }
    }

    private func advance() {
        if step == 2 {
            if (Int(age) ?? 0) < 18 {
                errorText = "tienes que tener 18 años o más."
                withAnimation(.linear(duration: 0.45)) { shakes += 1 }
                return
            }
            errorText = ""
        }
        flash += 1
        withAnimation(.spring(response: 0.5, dampingFraction: 0.85)) { step += 1 }
        typing = step == 1
    }

    private func goBack() {
        flash += 1
        withAnimation(.spring(response: 0.5, dampingFraction: 0.85)) { step -= 1 }
        typing = false
    }

    private func finish() {
        Task {
            await wixis.save([
                "onboarded": true,
                "name": name,
                "age": Int(age) ?? 0,
                "personality": custom.isEmpty ? personality : "otra",
                "personality_custom": custom,
                "assistant_name": assistant.isEmpty ? "WiXis" : assistant,
            ])
            withAnimation(Anim.fade) { leaving = true }
            try? await Task.sleep(nanoseconds: 260_000_000)
            done()
        }
    }

    private func pollGoogle() {
        Task {
            for _ in 0..<90 {
                await wixis.loadConfig()
                if !(wixis.config.google_email ?? "").isEmpty { break }
                try? await Task.sleep(nanoseconds: 2_000_000_000)
            }
        }
    }
}

func openURL(_ s: String) {
    guard let u = URL(string: s) else { return }
    #if os(macOS)
    #if os(macOS)
    NSWorkspace.shared.open(u)
    #else
    UIApplication.shared.open(u)
    #endif
    #else
    UIApplication.shared.open(u)
    #endif
}
