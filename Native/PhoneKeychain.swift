//
//  PhoneKeychain.swift
//  Lo que el iPhone necesita para seguir hablando cuando el Mac no esta: la direccion del
//  proveedor, el modelo y la clave. Se guarda en el Keychain al emparejar, nunca en el codigo
//  ni en UserDefaults.
//
#if os(iOS)
import Foundation
import Security

enum PhoneKeychain {
    private static let servicio = "com.yax.wixis.phone"

    static func save(_ value: String, for key: String) {
        guard let data = value.data(using: .utf8) else { return }
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                    kSecAttrService as String: servicio,
                                    kSecAttrAccount as String: key]
        SecItemDelete(query as CFDictionary)
        var nuevo = query
        nuevo[kSecValueData as String] = data
        nuevo[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
        SecItemAdd(nuevo as CFDictionary, nil)
    }

    static func read(_ key: String) -> String? {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                    kSecAttrService as String: servicio,
                                    kSecAttrAccount as String: key,
                                    kSecReturnData as String: true,
                                    kSecMatchLimit as String: kSecMatchLimitOne]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    static func delete(_ key: String) {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                    kSecAttrService as String: servicio,
                                    kSecAttrAccount as String: key]
        SecItemDelete(query as CFDictionary)
    }

    // Nombres de lo que se guarda.
    static let proveedor = "proveedor.base"
    static let modelo = "proveedor.modelo"
    static let clave = "proveedor.clave"
}
#endif
