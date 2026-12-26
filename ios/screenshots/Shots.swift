import XCTest

/// Walks the app's own demo and takes the App Store's five screens from it, as they are.
/// SHOTS_DIR is where they go, and SHOTS_INVITE a pairing link that is still good.
final class Shots: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "ai.ordewell.app")
    private let environment = ProcessInfo.processInfo.environment

    override func setUp() { continueAfterFailure = false }

    func testShots() throws {
        app.launchArguments = ["-AppleLanguages", "(en-US)", "-AppleLocale", "en_US"]
        app.launch()
        tap("Try the demo")
        tap("Let people save recipes")
        tap("Plan")
        // Two tasks at work, three done and three to go: the first moment a plan shows all of it.
        see("Plan, 3 of 8 done")
        see("Running 2")
        // An iPad has room for what is done too. On a phone it is under the edge, and opened for the next picture.
        let pad = UIDevice.current.userInterfaceIdiom == .pad
        if pad { tap("Done 3") }
        shoot("plan")
        if !pad {
            app.swipeUp()
            tap("Done 3")
            app.swipeUp()
        }
        tap("#3 Add a Save button")
        tap("Changes")
        tap("recipe.tsx")
        see("useSaved")
        shoot("changes")
        app.navigationBars.buttons.firstMatch.tap()

        see("Needs you, 1 waiting", for: 60)
        tap("Needs you, 1 waiting")
        see("Reply")
        shoot("question")
        app.navigationBars.buttons.firstMatch.tap()
        see("Let people choose a dark map")
        shoot("sessions")

        // It opens the question alone: nothing is connected to before Pair is tapped, and it is not.
        app.open(URL(string: try XCTUnwrap(environment["SHOTS_INVITE"]))!)
        see("Pair with")
        shoot("pairing")
    }

    private func shoot(_ name: String) {
        usleep(1_200_000) // whatever still moves comes to rest
        let file = URL(fileURLWithPath: environment["SHOTS_DIR"]!).appendingPathComponent("\(name).png")
        XCTAssertNoThrow(try XCUIScreen.main.screenshot().pngRepresentation.write(to: file))
    }

    private func see(_ text: String, for seconds: TimeInterval = 40) {
        let found = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: seconds), "\"\(text)\" was never on screen, but this:\n\(app.debugDescription)")
    }

    /// The last thing on screen that begins so: a button before a text, and what lies on top before what is under it.
    private func tap(_ start: String) {
        let end = Date().addingTimeInterval(20)
        while Date() < end {
            let all = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", start)).allElementsBoundByIndex
            let there = all.filter(\.isHittable)
            if let one = there.last(where: { $0.elementType != .staticText && $0.elementType != .other }) ?? there.last {
                one.tap()
                usleep(700_000)
                return
            }
            usleep(200_000)
        }
        XCTFail("\"\(start)\" was not there to tap, but this:\n\(app.debugDescription)")
    }
}
