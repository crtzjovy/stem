import UIKit
import WebKit
import UserNotifications
import CommonCrypto

@main
final class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
        return true
    }
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: nil, sessionRole: session.role)
        c.delegateClass = SceneDelegate.self
        return c
    }
    // show alerts even while Nector is open
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler done: @escaping (UNNotificationPresentationOptions) -> Void) {
        done([.banner, .sound])
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let ws = scene as? UIWindowScene else { return }
        let w = UIWindow(windowScene: ws)
        w.rootViewController = MainController()
        w.makeKeyAndVisible()
        window = w
    }
}

/// The app screen is web/index.html. Olymp Trade and MetaTrader 5 are separate web views laid over it.
final class MainController: UIViewController, WKScriptMessageHandlerWithReply, WKUIDelegate {
    private var main: WKWebView!
    private var sites: [String: WKWebView] = [:]

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 11/255, green: 17/255, blue: 25/255, alpha: 1)
        let cfg = WKWebViewConfiguration()
        cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "n")
        cfg.allowsInlineMediaPlayback = true
        main = WKWebView(frame: view.bounds, configuration: cfg)
        main.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        main.uiDelegate = self
        main.isOpaque = false
        main.backgroundColor = view.backgroundColor
        main.scrollView.contentInsetAdjustmentBehavior = .never
        main.scrollView.bounces = false
        view.addSubview(main)
        let web = Bundle.main.bundleURL.appendingPathComponent("web")
        main.loadFileURL(web.appendingPathComponent("index.html"), allowingReadAccessTo: web)
    }

    private func site(_ name: String, _ url: String) -> WKWebView {
        if let w = sites[name] { return w }
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()          // keeps you signed in
        cfg.allowsInlineMediaPlayback = true
        let w = WKWebView(frame: .zero, configuration: cfg)
        w.uiDelegate = self
        w.allowsBackForwardNavigationGestures = true
        sites[name] = w
        view.addSubview(w)
        if let u = URL(string: url) { w.load(URLRequest(url: u)) }
        return w
    }

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler reply: @escaping (Any?, String?) -> Void) {
        // Only the app's own pages may use the native functions, never a website.
        guard message.frameInfo.request.url?.isFileURL == true,
              let m = message.body as? [String: Any], let op = m["op"] as? String else {
            reply(nil, "not allowed"); return
        }
        func str(_ k: String) -> String { m[k] as? String ?? "" }
        func num(_ k: String) -> CGFloat { CGFloat((m[k] as? NSNumber)?.doubleValue ?? 0) }

        switch op {
        case "http":
            guard let u = URL(string: str("url")), u.scheme == "https" else { reply(nil, "bad address"); return }
            var r = URLRequest(url: u, timeoutInterval: 90)
            r.httpMethod = m["method"] as? String ?? "GET"
            for (k, v) in (m["headers"] as? [String: String]) ?? [:] { r.setValue(v, forHTTPHeaderField: k) }
            if let b = m["body"] as? String { r.httpBody = b.data(using: .utf8) }
            URLSession.shared.dataTask(with: r) { data, resp, err in
                DispatchQueue.main.async {
                    if let err = err { reply(nil, err.localizedDescription); return }
                    reply(["status": (resp as? HTTPURLResponse)?.statusCode ?? 0,
                           "body": String(data: data ?? Data(), encoding: .utf8) ?? ""], nil)
                }
            }.resume()
        case "show":
            let w = site(str("name"), str("url"))
            for (n, other) in sites { other.isHidden = n != str("name") }
            w.frame = CGRect(x: num("x"), y: num("y"), width: num("w"), height: num("h"))
            reply(true, nil)
        case "hide":
            sites.values.forEach { $0.isHidden = true }
            reply(true, nil)
        case "home":
            if let w = sites[str("name")], let u = URL(string: str("url")) { w.load(URLRequest(url: u)) }
            reply(true, nil)
        case "shot":
            guard let w = sites[str("name")], !w.isHidden, w.bounds.width > 10 else { reply(nil, "the site is not on screen"); return }
            w.takeSnapshot(with: nil) { image, err in
                guard let data = image?.jpegData(compressionQuality: 0.9) else {
                    reply(nil, err?.localizedDescription ?? "no picture"); return
                }
                reply(data.base64EncodedString(), nil)
            }
        case "notify":
            let content = UNMutableNotificationContent()
            content.title = str("title")
            content.body = str("text")
            content.sound = .default
            UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil))
            UINotificationFeedbackGenerator().notificationOccurred(.warning)
            reply(true, nil)
        case "awake":
            UIApplication.shared.isIdleTimerDisabled = (m["on"] as? Bool) ?? false
            reply(true, nil)
        case "hash":
            let pass = str("password"), salt = Array(str("salt").utf8)
            var out = [UInt8](repeating: 0, count: 32)
            let length = out.count
            let status = CCKeyDerivationPBKDF(CCPBKDFAlgorithm(kCCPBKDF2), pass, pass.utf8.count, salt, salt.count,
                                              CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA1), 20000, &out, length)
            if status == 0 { reply(out.map { String(format: "%02x", $0) }.joined(), nil) }
            else { reply(nil, "could not protect the password") }
        default:
            reply(nil, "unknown")
        }
    }

    // pop-up windows (for example "sign in with...") open in the same view
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if action.targetFrame == nil { webView.load(action.request) }
        return nil
    }

    // without these, alert() and confirm() do nothing inside a web view
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(a, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(a, animated: true)
    }
}
