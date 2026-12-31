//
//  DirectChat.swift
//  El chat cuando el Mac no esta: se llama al proveedor de IA directamente con lo que se
//  guardo en el Keychain al emparejar. Solo texto: lo que necesite el Mac (controlar apps,
//  archivos, conectores) se responde diciendo que hace falta el Mac.
//
#if os(iOS)
import Foundation

struct DirectMessage: Codable {
    var role: String
    var content: String
}

enum DirectChat {
    struct Failure: LocalizedError {
        let errorDescription: String?
    }

    /// Si hay con qué hablar sin el Mac.
    static var available: Bool {
        guard let base = PhoneKeychain.read(PhoneKeychain.proveedor), !base.isEmpty,
              let key = PhoneKeychain.read(PhoneKeychain.clave), !key.isEmpty else { return false }
        return true
    }

    /// Una respuesta del proveedor, con el mismo formato que usa el Mac.
    static func ask(_ messages: [DirectMessage]) async throws -> String {
        guard let base = PhoneKeychain.read(PhoneKeychain.proveedor),
              let key = PhoneKeychain.read(PhoneKeychain.clave),
              let url = URL(string: base.hasSuffix("/") ? base + "chat/completions" : base + "/chat/completions") else {
            throw Failure(errorDescription: "no tengo con qué hablar sin el Mac")
        }
        let modelo = PhoneKeychain.read(PhoneKeychain.modelo) ?? "gpt-4o-mini"
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = 60
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("Bearer \(key)", forHTTPHeaderField: "Authorization")
        var cuerpo: [String: Any] = [
            "model": modelo,
            "messages": messages.map { ["role": $0.role, "content": $0.content] },
        ]
        cuerpo["stream"] = false
        req.httpBody = try JSONSerialization.data(withJSONObject: cuerpo)
        let (data, resp) = try await URLSession.shared.data(for: req)
        guard let http = resp as? HTTPURLResponse, http.statusCode == 200 else {
            throw Failure(errorDescription: "el proveedor no contesto (\((resp as? HTTPURLResponse)?.statusCode ?? 0))")
        }
        guard let obj = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let opciones = obj["choices"] as? [[String: Any]],
              let primero = opciones.first,
              let mensaje = primero["message"] as? [String: Any],
              let texto = mensaje["content"] as? String else {
            throw Failure(errorDescription: "respuesta rara del proveedor")
        }
        return texto
    }
}
#endif
