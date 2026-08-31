import CoreMotion
import Foundation
import React

@objc(PasoClock)
class PasoClock: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc func getElapsedRealtime(
    _ resolve: RCTPromiseResolveBlock,
    reject: RCTPromiseRejectBlock
  ) {
    resolve(ProcessInfo.processInfo.systemUptime * 1000)
  }
}

@objc(PasoActivity)
class PasoActivity: NSObject {
  private let pedometer = CMPedometer()

  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc func startTracking(
    _ resolve: RCTPromiseResolveBlock,
    reject: RCTPromiseRejectBlock
  ) {
    resolve(true)
  }

  @objc func stopTracking(
    _ resolve: RCTPromiseResolveBlock,
    reject: RCTPromiseRejectBlock
  ) {
    resolve(true)
  }

  @objc func requestPermissions(
    _ resolve: RCTPromiseResolveBlock,
    reject: RCTPromiseRejectBlock
  ) {
    resolve(CMPedometer.isStepCountingAvailable())
  }

  @objc func readSnapshot(
    _ resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock
  ) {
    let elapsed = ProcessInfo.processInfo.systemUptime * 1000
    let wall = Date().timeIntervalSince1970 * 1000
    guard CMPedometer.isStepCountingAvailable() else {
      resolve([
        "steps": 0,
        "sensorCounter": 0,
        "distanceMeters": 0,
        "activeMinutes": 0,
        "elapsedMs": elapsed,
        "wallMs": wall,
        "source": "core_motion",
        "recordingMethod": "unknown",
        "sensorAvailable": false,
      ])
      return
    }
    let start = Calendar.current.startOfDay(for: Date())
    pedometer.queryPedometerData(from: start, to: Date()) { data, _ in
      let steps = data?.numberOfSteps.intValue ?? 0
      resolve([
        "steps": steps,
        "sensorCounter": steps,
        "distanceMeters": data?.distance?.doubleValue ?? 0,
        "activeMinutes": 0,
        "elapsedMs": elapsed,
        "wallMs": wall,
        "source": "core_motion",
        "recordingMethod": "automatic",
        "sensorAvailable": true,
      ])
    }
  }
}

@objc(PasoAppBlock)
class PasoAppBlock: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc func getBlockingCapability(
    _ resolve: RCTPromiseResolveBlock,
    reject: RCTPromiseRejectBlock
  ) {
    resolve([
      "supported": false,
      "reason": "family_controls_entitlement_required",
    ])
  }

  @objc func getInstalledApps(
    _ resolve: RCTPromiseResolveBlock,
    reject: RCTPromiseRejectBlock
  ) {
    resolve([])
  }

  @objc func getPermissionStatus(
    _ resolve: RCTPromiseResolveBlock,
    reject: RCTPromiseRejectBlock
  ) {
    resolve([
      "activityRecognition": false,
      "usageStats": false,
      "overlay": false,
      "accessibility": false,
      "notifications": true,
      "exactAlarms": false,
      "healthConnect": false,
      "motion": CMPedometer.isStepCountingAvailable(),
    ])
  }

  @objc func openUsageAccessSettings(_ resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) { resolve(true) }
  @objc func openOverlaySettings(_ resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) { resolve(true) }
  @objc func openAccessibilitySettings(_ resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) { resolve(true) }
  @objc func openNotificationSettings(_ resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) { resolve(true) }
  @objc func openExactAlarmSettings(_ resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) { resolve(true) }
  @objc func requestIgnoreBatteryOptimizations(_ resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) { resolve(true) }
  @objc func syncPolicy(_ json: String, resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) { resolve(true) }
  @objc func dismissLock(_ packageName: String, resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) { resolve(true) }
  @objc func openPaso(_ resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) { resolve(true) }
  @objc func goHome(_ resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) { resolve(true) }
}

@objc(PasoSchedule)
class PasoSchedule: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc func scheduleExact(_ id: NSNumber, triggerAtWallMs: NSNumber, resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) {
    resolve("unsupported")
  }

  @objc func cancel(_ id: NSNumber, resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) {
    resolve(true)
  }

  @objc func cancelAll(_ resolve: RCTPromiseResolveBlock, reject: RCTPromiseRejectBlock) {
    resolve(true)
  }
}
