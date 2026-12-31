// Saca por pantalla el numero de la ventana de WiXis, para capturarla sola.
import CoreGraphics
import Foundation

let opciones: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
let lista = CGWindowListCopyWindowInfo(opciones, kCGNullWindowID) as? [[String: Any]] ?? []
for w in lista {
    let duenyo = w[kCGWindowOwnerName as String] as? String ?? ""
    let capa = w[kCGWindowLayer as String] as? Int ?? 1
    if duenyo.lowercased().contains("wixis") && capa == 0 {
        if let numero = w[kCGWindowNumber as String] as? Int {
            print(numero)
            exit(0)
        }
    }
}
FileHandle.standardError.write("no encontre la ventana de WiXis\n".data(using: .utf8)!)
exit(2)
