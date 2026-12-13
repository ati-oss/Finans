import SwiftUI
import Capacitor
import LocalAuthentication

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        FilizViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

class FilizViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(BioPlugin())
    }
}

// Face ID: WebAuthn uygulama içinde çalışmadığı için kilit, cihazın kendi doğrulamasını buradan kullanır.
@objc(BioPlugin)
public class BioPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BioPlugin"
    public let jsName = "Bio"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "verify", returnType: CAPPluginReturnPromise)
    ]

    @objc func available(_ call: CAPPluginCall) {
        var err: NSError?
        call.resolve(["ok": LAContext().canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err)])
    }

    @objc func verify(_ call: CAPPluginCall) {
        LAContext().evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: call.getString("reason") ?? "Filiz") { ok, _ in
            if ok { call.resolve() } else { call.reject("failed") }
        }
    }
}
