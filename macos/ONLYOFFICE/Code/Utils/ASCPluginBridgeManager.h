//
//  ASCPluginBridgeManager.h
//  McAllister Doc Center
//
//  Manages embedded sidecar Node.js services declared by built-in or external
//  Doc Center plugins (start on plugin init, stay resident across active tabs,
//  auto-restart on crash while leased, and cleanly terminate when leases drop
//  to zero or when the application exits).
//

#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

@interface ASCPluginBridgeManager : NSObject

+ (instancetype)sharedInstance;

/// Acquire a lease for a plugin bridge service from a CEF view (`senderId`) and start it if not running.
/// `jsonParam` is a JSON object with keys: `id`, `guid`, `entry`, optional `port`, `healthPath`, `runtime`.
- (void)startServiceWithJson:(NSString *)jsonParam senderId:(NSInteger)senderId;

/// Release a lease for a plugin bridge service held by `senderId`; stops the service if no leases remain.
- (void)stopServiceWithJson:(NSString *)jsonParam senderId:(NSInteger)senderId;

/// Release all plugin bridge leases associated with a closing CEF view (`senderId`).
- (void)releaseAllForViewId:(NSInteger)senderId;

/// Synchronously stop all managed plugin bridge processes (called on application termination).
- (void)stopAllServicesSynchronously;

/// Return live status snapshots for known embedded plugin bridge services (mail-radar, shiptrack, etc.).
- (NSArray<NSDictionary *> *)serviceStatusSnapshots;

/// Restart a managed plugin bridge service by its serviceId (e.g. "mail-radar" or "shiptrack").
- (void)restartServiceWithId:(NSString *)serviceId;

/// Return the log file path for a given serviceId (creating parent dir if needed).
- (NSString *)logPathForServiceId:(NSString *)serviceId;

@end

NS_ASSUME_NONNULL_END
