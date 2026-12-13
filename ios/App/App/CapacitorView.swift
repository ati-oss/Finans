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
        bridge?.registerPluginInstance(FilizPlugin())
    }
}

// Face ID: WebAuthn uygulama içinde çalışmadığı için kilit, cihazın kendi doğrulamasını buradan kullanır.
// Yedek: WKWebView dosya indirmeyi desteklemediği için yedek iOS paylaşım menüsüyle kaydedilir.
@objc(FilizPlugin)
public class FilizPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FilizPlugin"
    public let jsName = "Filiz"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "verify", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "share", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "haptic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "settings", returnType: CAPPluginReturnPromise)
    ]

    // Referansı tutuyoruz: yerel değişken hemen yok olursa iOS titreşimi çalmadan bırakabiliyor
    private var fb: UINotificationFeedbackGenerator?

    @objc func haptic(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let g: UINotificationFeedbackGenerator
            if #available(iOS 17.5, *), let v = self.bridge?.viewController?.view { g = UINotificationFeedbackGenerator(view: v) } else { g = UINotificationFeedbackGenerator() }
            self.fb = g
            g.prepare()
            g.notificationOccurred(.success)
            call.resolve()
        }
    }

    // iOS izni ikinci kez sormaz; reddedildiyse uygulamanın bildirim ayarını doğrudan açarız
    @objc func settings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let url = URL(string: UIApplication.openNotificationSettingsURLString) else { call.reject("url"); return }
            UIApplication.shared.open(url) { ok in ok ? call.resolve() : call.reject("open") }
        }
    }

    @objc func available(_ call: CAPPluginCall) {
        var err: NSError?
        call.resolve(["ok": LAContext().canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err)])
    }

    @objc func verify(_ call: CAPPluginCall) {
        LAContext().evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: call.getString("reason") ?? "Filiz") { ok, _ in
            if ok { call.resolve() } else { call.reject("failed") }
        }
    }

    @objc func share(_ call: CAPPluginCall) {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(call.getString("name") ?? "filiz.json")
        do { try (call.getString("text") ?? "").write(to: url, atomically: true, encoding: .utf8) } catch { call.reject("write"); return }
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { call.reject("novc"); return }
            let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = vc.view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.maxY - 80, width: 0, height: 0)
            sheet.completionWithItemsHandler = { _, done, _, _ in
                try? FileManager.default.removeItem(at: url)
                if done { call.resolve() } else { call.reject("cancel", "AbortError") }
            }
            vc.present(sheet, animated: true)
        }
    }
}
