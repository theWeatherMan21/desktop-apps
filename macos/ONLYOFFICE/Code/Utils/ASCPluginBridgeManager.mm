//
//  ASCPluginBridgeManager.mm
//  McAllister Doc Center
//

#import "ASCPluginBridgeManager.h"
#include <signal.h>
#include <unistd.h>

@interface ASCManagedPluginBridge : NSObject
@property (nonatomic, copy) NSString *serviceId;
@property (nonatomic, copy) NSString *guid;
@property (nonatomic, copy) NSString *entryPath;
@property (nonatomic, copy) NSString *workingDir;
@property (nonatomic, copy) NSString *runtimeMode;
@property (nonatomic, copy) NSString *nodePath;
@property (nonatomic, assign) NSInteger port;
@property (nonatomic, copy, nullable) NSDictionary<NSString *, NSString *> *extraEnv;
@property (nonatomic, strong) NSMutableSet<NSNumber *> *activeViewIds;
@property (nonatomic, strong, nullable) NSTask *task;
@property (nonatomic, strong, nullable) NSPipe *stdinPipe;
@property (nonatomic, strong, nullable) NSFileHandle *logHandle;
@property (nonatomic, assign) BOOL stopping;
@property (nonatomic, assign) NSInteger consecutiveCrashes;
@property (nonatomic, strong, nullable) NSDate *lastLaunchDate;
@property (nonatomic, assign) uint64_t stopGeneration;
@end

@implementation ASCManagedPluginBridge
- (instancetype)init {
    self = [super init];
    if (self) {
        _activeViewIds = [NSMutableSet set];
    }
    return self;
}
@end

@interface ASCPluginBridgeManager ()
@property (nonatomic, strong) dispatch_queue_t queue;
@property (nonatomic, strong) NSMutableDictionary<NSString *, ASCManagedPluginBridge *> *services;
@property (nonatomic, assign) BOOL terminatingAll;
@end

@implementation ASCPluginBridgeManager

+ (instancetype)sharedInstance {
    static ASCPluginBridgeManager *instance = nil;
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        instance = [[self alloc] init];
    });
    return instance;
}

- (instancetype)init {
    self = [super init];
    if (self) {
        _queue = dispatch_queue_create("com.mcallister.doccenter.plugin-bridge-manager", DISPATCH_QUEUE_SERIAL);
        _services = [NSMutableDictionary dictionary];
        _terminatingAll = NO;
    }
    return self;
}

#pragma mark - Helpers

+ (NSDictionary * _Nullable)parseJsonObject:(NSString *)jsonString {
    if (!jsonString.length) return nil;
    NSData *data = [jsonString dataUsingEncoding:NSUTF8StringEncoding];
    if (!data) return nil;
    id obj = [NSJSONSerialization JSONObjectWithData:data options:0 error:nil];
    return [obj isKindOfClass:[NSDictionary class]] ? (NSDictionary *)obj : nil;
}

+ (NSString *)sanitizeIdentifier:(NSString *)raw {
    if (!raw.length) return @"plugin";
    NSCharacterSet *allowed = [NSCharacterSet characterSetWithCharactersInString:@"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_"];
    NSMutableString *out = [NSMutableString stringWithCapacity:raw.length];
    for (NSUInteger i = 0; i < raw.length; i++) {
        unichar c = [raw characterAtIndex:i];
        if ([allowed characterIsMember:c]) {
            [out appendFormat:@"%C", c];
        } else {
            [out appendString:@"-"];
        }
    }
    return out.length ? out : @"plugin";
}

+ (NSComparisonResult)compareVersion:(NSString *)v1 withVersion:(NSString *)v2 {
    NSString *base1 = [[v1 componentsSeparatedByString:@"-"] firstObject] ?: @"0";
    NSString *base2 = [[v2 componentsSeparatedByString:@"-"] firstObject] ?: @"0";
    NSArray<NSString *> *p1 = [base1 componentsSeparatedByString:@"."];
    NSArray<NSString *> *p2 = [base2 componentsSeparatedByString:@"."];
    NSUInteger maxLen = MAX(p1.count, p2.count);
    for (NSUInteger i = 0; i < maxLen; i++) {
        NSInteger n1 = (i < p1.count) ? [p1[i] integerValue] : 0;
        NSInteger n2 = (i < p2.count) ? [p2[i] integerValue] : 0;
        if (n1 < n2) return NSOrderedAscending;
        if (n1 > n2) return NSOrderedDescending;
    }
    return NSOrderedSame;
}

+ (NSDictionary * _Nullable)readPluginConfigAtDir:(NSString *)pluginDir {
    NSString *cfgPath = [pluginDir stringByAppendingPathComponent:@"config.json"];
    NSData *data = [NSData dataWithContentsOfFile:cfgPath];
    if (!data) return nil;
    id obj = [NSJSONSerialization JSONObjectWithData:data options:0 error:nil];
    return [obj isKindOfClass:[NSDictionary class]] ? (NSDictionary *)obj : nil;
}

+ (NSString * _Nullable)resolvePluginRootForGuid:(NSString *)guid outConfig:(NSDictionary * _Nullable * _Nullable)outConfig {
    if (!guid.length ||
        [guid containsString:@"/"] ||
        [guid containsString:@"\\"] ||
        [guid containsString:@".."]) {
        return nil;
    }

    NSString *cleanGuid = guid;
    if ([cleanGuid hasPrefix:@"asc."]) {
        cleanGuid = [cleanGuid substringFromIndex:4];
    }

    NSFileManager *fm = [NSFileManager defaultManager];
    NSString *resPath = [[NSBundle mainBundle] resourcePath] ?: @"";
    NSString *bundledDir = [[resPath stringByAppendingPathComponent:@"editors/sdkjs-plugins"]
                            stringByAppendingPathComponent:cleanGuid];

    NSString *bundleId = [[NSBundle mainBundle] bundleIdentifier] ?: @"com.mcallister.doccenter";
    NSString *appSupport = [NSSearchPathForDirectoriesInDomains(NSApplicationSupportDirectory, NSUserDomainMask, YES) firstObject] ?: @"";
    NSString *userDir = [[[appSupport stringByAppendingPathComponent:bundleId]
                          stringByAppendingPathComponent:@"data/sdkjs-plugins"]
                         stringByAppendingPathComponent:cleanGuid];

    BOOL bundledExists = [fm fileExistsAtPath:[bundledDir stringByAppendingPathComponent:@"config.json"]];
    BOOL userExists = [fm fileExistsAtPath:[userDir stringByAppendingPathComponent:@"config.json"]];

    NSDictionary *bundledCfg = bundledExists ? [self readPluginConfigAtDir:bundledDir] : nil;
    NSDictionary *userCfg = userExists ? [self readPluginConfigAtDir:userDir] : nil;

    NSString *chosenDir = nil;
    NSDictionary *chosenCfg = nil;
    if (bundledExists && userExists) {
        NSString *bVer = [bundledCfg[@"version"] isKindOfClass:[NSString class]] ? bundledCfg[@"version"] : @"0.0.0";
        NSString *uVer = [userCfg[@"version"] isKindOfClass:[NSString class]] ? userCfg[@"version"] : @"0.0.0";
        if ([self compareVersion:uVer withVersion:bVer] == NSOrderedDescending) {
            chosenDir = userDir;
            chosenCfg = userCfg;
        } else {
            chosenDir = bundledDir;
            chosenCfg = bundledCfg;
        }
    } else if (bundledExists) {
        chosenDir = bundledDir;
        chosenCfg = bundledCfg;
    } else if (userExists) {
        chosenDir = userDir;
        chosenCfg = userCfg;
    }

    if (outConfig) {
        *outConfig = chosenCfg;
    }
    return chosenDir ? [chosenDir stringByStandardizingPath] : nil;
}

/// Runtime resolution abstraction:
/// - Default ("bundled" or empty): strictly forces `.app/Contents/Resources/bin/node` so core bridges
///   and first-party plugins are completely isolated from host Homebrew/nvm changes.
/// - Optional override for external plugins needing host toolchains (e.g. npx):
///   * "system" -> resolves DOC_CENTER_NODE_BIN, /opt/homebrew/bin/node, /usr/local/bin/node,
///                 ~/.local/bin/node, ~/.volta/bin/node, newest ~/.nvm/versions/node/*/bin/node, PATH.
///   * "/abs/path" or "~/..." -> uses the explicitly configured executable path.
+ (NSString * _Nullable)resolveNodeBinaryForRuntimeMode:(NSString * _Nullable)requestedMode
                                      outRuntimeLabel:(NSString * _Nullable * _Nullable)outRuntimeLabel {
    NSFileManager *fm = [NSFileManager defaultManager];
    NSDictionary<NSString *, NSString *> *env = [[NSProcessInfo processInfo] environment];

    NSString *mode = requestedMode;
    NSString *envOverride = env[@"DOC_CENTER_PLUGIN_RUNTIME_OVERRIDE"];
    if (envOverride.length > 0) {
        mode = envOverride;
    }
    if (!mode.length) {
        mode = @"bundled";
    }
    NSString *lower = [mode lowercaseString];

    // 1. Default strict bundled runtime (.app/Contents/Resources/bin/node)
    if ([lower isEqualToString:@"bundled"]) {
        NSString *bundledNode = [[[NSBundle mainBundle] resourcePath] stringByAppendingPathComponent:@"bin/node"];
        if (outRuntimeLabel) *outRuntimeLabel = @"bundled";
        if ([fm isExecutableFileAtPath:bundledNode]) {
            return bundledNode;
        }
        NSLog(@"[ASCPluginBridgeManager] ERROR: Bundled Node runtime missing or not executable at %@", bundledNode);
        return nil;
    }

    // 2. Explicit absolute/tilde executable path override
    if ([mode hasPrefix:@"/"] || [mode hasPrefix:@"~/"]) {
        NSString *expanded = [mode stringByExpandingTildeInPath];
        if (outRuntimeLabel) *outRuntimeLabel = @"custom";
        if ([fm isExecutableFileAtPath:expanded]) {
            return expanded;
        }
        NSLog(@"[ASCPluginBridgeManager] ERROR: Custom runtime not executable at %@", expanded);
        return nil;
    }

    // 3. Opt-in system runtime resolution (for future external plugins that require host toolchains)
    if ([lower isEqualToString:@"system"]) {
        if (outRuntimeLabel) *outRuntimeLabel = @"system";
        NSMutableArray<NSString *> *candidates = [NSMutableArray array];
        if (env[@"DOC_CENTER_NODE_BIN"].length > 0) {
            [candidates addObject:env[@"DOC_CENTER_NODE_BIN"]];
        }
        NSString *home = NSHomeDirectory();
        [candidates addObject:@"/opt/homebrew/bin/node"];
        [candidates addObject:@"/usr/local/bin/node"];
        [candidates addObject:[home stringByAppendingPathComponent:@".local/bin/node"]];
        [candidates addObject:[home stringByAppendingPathComponent:@".volta/bin/node"]];

        // Newest nvm Node version if installed
        NSString *nvmBase = [home stringByAppendingPathComponent:@".nvm/versions/node"];
        NSArray<NSString *> *nvmVersions = [[fm contentsOfDirectoryAtPath:nvmBase error:nil]
                                            sortedArrayUsingComparator:^NSComparisonResult(NSString *a, NSString *b) {
            return [b compare:a options:NSNumericSearch];
        }];
        for (NSString *ver in nvmVersions) {
            [candidates addObject:[[nvmBase stringByAppendingPathComponent:ver] stringByAppendingPathComponent:@"bin/node"]];
        }

        // PATH fallback
        NSString *pathEnv = env[@"PATH"] ?: @"";
        for (NSString *dir in [pathEnv componentsSeparatedByString:@":"]) {
            if (dir.length > 0) {
                [candidates addObject:[dir stringByAppendingPathComponent:@"node"]];
            }
        }

        for (NSString *cand in candidates) {
            if ([fm isExecutableFileAtPath:cand]) {
                return cand;
            }
        }
        NSLog(@"[ASCPluginBridgeManager] ERROR: System Node runtime requested but not found");
        return nil;
    }

    NSLog(@"[ASCPluginBridgeManager] ERROR: Unknown runtime mode '%@'", mode);
    return nil;
}

+ (NSFileHandle * _Nullable)openLogFileHandleForServiceId:(NSString *)serviceId {
    NSString *logsDir = [NSHomeDirectory() stringByAppendingPathComponent:@"Library/Logs"];
    NSFileManager *fm = [NSFileManager defaultManager];
    [fm createDirectoryAtPath:logsDir withIntermediateDirectories:YES attributes:nil error:nil];

    NSString *fileName = [NSString stringWithFormat:@"mcallister-doc-center-bridge-%@.log",
                          [self sanitizeIdentifier:serviceId]];
    NSString *logPath = [logsDir stringByAppendingPathComponent:fileName];

    NSDictionary *attrs = [fm attributesOfItemAtPath:logPath error:nil];
    if (attrs && [attrs fileSize] > (2 * 1024 * 1024)) {
        [@"" writeToFile:logPath atomically:YES encoding:NSUTF8StringEncoding error:nil];
    } else if (![fm fileExistsAtPath:logPath]) {
        [fm createFileAtPath:logPath contents:[NSData data] attributes:nil];
    }

    NSFileHandle *fh = [NSFileHandle fileHandleForWritingAtPath:logPath];
    [fh seekToEndOfFile];
    return fh;
}

#pragma mark - Process Management (must run on self.queue)

- (void)_launchRecordLocked:(ASCManagedPluginBridge *)record {
    if (self.terminatingAll || record.activeViewIds.count == 0) {
        return;
    }
    if (record.task && record.task.isRunning) {
        return;
    }

    record.stopping = NO;
    record.lastLaunchDate = [NSDate date];

    NSTask *task = [[NSTask alloc] init];
    task.executableURL = [NSURL fileURLWithPath:record.nodePath];
    task.arguments = @[record.entryPath];
    task.currentDirectoryURL = [NSURL fileURLWithPath:record.workingDir];

    NSMutableDictionary<NSString *, NSString *> *env = [NSMutableDictionary dictionaryWithDictionary:[[NSProcessInfo processInfo] environment]];
    if (record.extraEnv.count > 0) {
        NSString *home = NSHomeDirectory();
        for (NSString *rawKey in record.extraEnv) {
            if (![rawKey isKindOfClass:[NSString class]] || !rawKey.length) continue;
            // Block dynamic loader injection variables from plugin manifests.
            if ([rawKey hasPrefix:@"DYLD_"] || [rawKey hasPrefix:@"LD_"] || [rawKey isEqualToString:@"PATH"]) continue;
            id rawVal = record.extraEnv[rawKey];
            NSString *valStr = [rawVal isKindOfClass:[NSString class]] ? (NSString *)rawVal : [rawVal respondsToSelector:@selector(stringValue)] ? [rawVal stringValue] : nil;
            if (!valStr) continue;
            if ([valStr isEqualToString:@"~"]) {
                valStr = home;
            } else if ([valStr hasPrefix:@"~/"]) {
                valStr = [home stringByAppendingPathComponent:[valStr substringFromIndex:2]];
            }
            env[rawKey] = valStr;
        }
    }
    env[@"DOC_CENTER_PARENT_WATCH"] = @"1";
    env[@"DOC_CENTER_PARENT_PID"] = [NSString stringWithFormat:@"%d", getpid()];
    env[@"DOC_CENTER_MANAGED_BY_HOST"] = @"1";
    env[@"DOC_CENTER_BRIDGE_RUNTIME"] = record.runtimeMode ?: @"bundled";
    if (record.port > 0) {
        NSString *portStr = [NSString stringWithFormat:@"%ld", (long)record.port];
        env[@"DOC_CENTER_BRIDGE_PORT"] = portStr;
        if ([record.serviceId isEqualToString:@"mail-radar"]) {
            env[@"DOC_CENTER_MAIL_BRIDGE_PORT"] = portStr;
        } else if ([record.serviceId isEqualToString:@"shiptrack"]) {
            env[@"SHIPTRACK_PORT"] = portStr;
        }
    }

    NSString *existingPath = env[@"PATH"] ?: @"/usr/bin:/bin:/usr/sbin:/sbin";
    if ([record.runtimeMode isEqualToString:@"system"]) {
        NSString *homeBin = [NSHomeDirectory() stringByAppendingPathComponent:@".local/bin"];
        env[@"PATH"] = [NSString stringWithFormat:@"/opt/homebrew/bin:/usr/local/bin:%@:%@", homeBin, existingPath];
    } else {
        NSString *bundledBinDir = [record.nodePath stringByDeletingLastPathComponent];
        env[@"PATH"] = [NSString stringWithFormat:@"%@:/opt/homebrew/bin:/usr/local/bin:%@", bundledBinDir, existingPath];
    }
    task.environment = env;

    // Hold stdin pipe open: if Doc Center exits or crashes, kernel closes the pipe and server.mjs exits immediately.
    NSPipe *stdinPipe = [NSPipe pipe];
    task.standardInput = stdinPipe;

    NSFileHandle *logHandle = [ASCPluginBridgeManager openLogFileHandleForServiceId:record.serviceId];
    if (logHandle) {
        task.standardOutput = logHandle;
        task.standardError = logHandle;
    }

    __weak typeof(self) weakSelf = self;
    __weak typeof(record) weakRecord = record;
    __weak typeof(task) weakTask = task;
    task.terminationHandler = ^(NSTask *terminatedTask) {
        __strong typeof(weakSelf) strongSelf = weakSelf;
        if (!strongSelf) return;
        dispatch_async(strongSelf.queue, ^{
            __strong typeof(weakRecord) rec = weakRecord;
            if (!rec) return;
            if (rec.task == terminatedTask || rec.task == weakTask) {
                rec.task = nil;
                @try { [rec.stdinPipe.fileHandleForWriting closeFile]; } @catch (NSException *e) {}
                rec.stdinPipe = nil;
                @try { [rec.logHandle closeFile]; } @catch (NSException *e) {}
                rec.logHandle = nil;
            }
            if (strongSelf.terminatingAll || rec.stopping || rec.activeViewIds.count == 0) {
                return;
            }

            NSTimeInterval lived = rec.lastLaunchDate ? [[NSDate date] timeIntervalSinceDate:rec.lastLaunchDate] : 0;
            if (lived > 10.0) {
                rec.consecutiveCrashes = 0;
            } else {
                rec.consecutiveCrashes += 1;
            }

            if (rec.consecutiveCrashes > 5) {
                NSLog(@"[ASCPluginBridgeManager] Bridge '%@' crashed %ld times quickly; pausing auto-restart.",
                      rec.serviceId, (long)rec.consecutiveCrashes);
                return;
            }

            NSInteger delaySec = MIN((1 << MAX(0, rec.consecutiveCrashes - 1)), 8);
            NSLog(@"[ASCPluginBridgeManager] Bridge '%@' exited unexpectedly (status=%d); restarting in %lds...",
                  rec.serviceId, terminatedTask.terminationStatus, (long)delaySec);
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(delaySec * NSEC_PER_SEC)), strongSelf.queue, ^{
                if (!strongSelf.terminatingAll && !rec.stopping && rec.activeViewIds.count > 0) {
                    [strongSelf _launchRecordLocked:rec];
                }
            });
        });
    };

    NSError *launchErr = nil;
    if (![task launchAndReturnError:&launchErr]) {
        NSLog(@"[ASCPluginBridgeManager] Failed to launch bridge '%@' (%@ %@): %@",
              record.serviceId, record.nodePath, record.entryPath, launchErr);
        @try { [stdinPipe.fileHandleForWriting closeFile]; } @catch (NSException *e) {}
        @try { [logHandle closeFile]; } @catch (NSException *e) {}
        return;
    }

    record.task = task;
    record.stdinPipe = stdinPipe;
    record.logHandle = logHandle;
    NSLog(@"[ASCPluginBridgeManager] Started bridge '%@' (pid=%d, runtime=%@, node=%@, entry=%@)",
          record.serviceId, task.processIdentifier, record.runtimeMode, record.nodePath, record.entryPath);
}

- (void)_terminateRecordLocked:(ASCManagedPluginBridge *)record synchronous:(BOOL)synchronous {
    record.stopping = YES;
    NSTask *task = record.task;
    NSPipe *stdinPipe = record.stdinPipe;
    NSFileHandle *logHandle = record.logHandle;

    record.task = nil;
    record.stdinPipe = nil;
    record.logHandle = nil;

    // Close stdin first -> triggers instant EOF shutdown inside server.mjs.
    if (stdinPipe) {
        @try { [stdinPipe.fileHandleForWriting closeFile]; } @catch (NSException *e) {}
    }

    if (task && task.isRunning) {
        pid_t pid = task.processIdentifier;
        NSLog(@"[ASCPluginBridgeManager] Stopping bridge '%@' (pid=%d, sync=%d)",
              record.serviceId, pid, synchronous ? 1 : 0);
        kill(pid, SIGTERM);

        if (synchronous) {
            for (int i = 0; i < 30 && task.isRunning; i++) {
                usleep(50000); // 50ms * 30 = 1.5s max
            }
            if (task.isRunning) {
                NSLog(@"[ASCPluginBridgeManager] Force-killing stubborn bridge '%@' (pid=%d)", record.serviceId, pid);
                kill(pid, SIGKILL);
                for (int i = 0; i < 10 && task.isRunning; i++) {
                    usleep(20000);
                }
            }
        } else {
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(1500 * NSEC_PER_MSEC)), self.queue, ^{
                if (task.isRunning) {
                    NSLog(@"[ASCPluginBridgeManager] Force-killing lingering bridge '%@' (pid=%d)", record.serviceId, pid);
                    kill(pid, SIGKILL);
                }
            });
        }
    }

    if (logHandle) {
        @try { [logHandle closeFile]; } @catch (NSException *e) {}
    }
}

- (void)_scheduleStopIfIdleLocked:(ASCManagedPluginBridge *)record {
    if (record.activeViewIds.count > 0) return;
    record.stopGeneration += 1;
    uint64_t gen = record.stopGeneration;

    // Brief 400ms grace period avoids flapping when a tab reloads; zero-delay on app termination.
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(400 * NSEC_PER_MSEC)), self.queue, ^{
        if (self.terminatingAll) return;
        if (record.stopGeneration != gen) return;
        if (record.activeViewIds.count == 0) {
            [self _terminateRecordLocked:record synchronous:NO];
        }
    });
}

#pragma mark - Public API

- (void)startServiceWithJson:(NSString *)jsonParam senderId:(NSInteger)senderId {
    NSDictionary *payload = [ASCPluginBridgeManager parseJsonObject:jsonParam];
    if (!payload) return;

    NSString *guid = [payload[@"guid"] isKindOfClass:[NSString class]] ? payload[@"guid"] : @"";
    if (!guid.length) return;

    dispatch_async(self.queue, ^{
        if (self.terminatingAll) return;

        NSDictionary *pluginCfg = nil;
        NSString *pluginRoot = [ASCPluginBridgeManager resolvePluginRootForGuid:guid outConfig:&pluginCfg];
        if (!pluginRoot.length) {
            NSLog(@"[ASCPluginBridgeManager] Plugin directory not found for guid %@", guid);
            return;
        }

        NSDictionary *cfgService = [pluginCfg[@"service"] isKindOfClass:[NSDictionary class]] ? pluginCfg[@"service"] : nil;

        NSString *serviceId = [cfgService[@"id"] isKindOfClass:[NSString class]] ? cfgService[@"id"] : nil;
        if (!serviceId.length && [payload[@"id"] isKindOfClass:[NSString class]]) {
            serviceId = payload[@"id"];
        }
        if (!serviceId.length) {
            serviceId = [ASCPluginBridgeManager sanitizeIdentifier:guid];
        }

        NSString *entryRel = [cfgService[@"entry"] isKindOfClass:[NSString class]] ? cfgService[@"entry"] : nil;
        if (!entryRel.length && [payload[@"entry"] isKindOfClass:[NSString class]]) {
            entryRel = payload[@"entry"];
        }
        if (!entryRel.length ||
            [entryRel hasPrefix:@"/"] ||
            [entryRel containsString:@".."] ||
            [entryRel containsString:@"\\"]) {
            NSLog(@"[ASCPluginBridgeManager] Invalid bridge entry '%@' for service '%@'", entryRel, serviceId);
            return;
        }

        NSString *entryAbs = [[pluginRoot stringByAppendingPathComponent:entryRel] stringByStandardizingPath];
        NSString *requiredPrefix = [pluginRoot stringByAppendingString:@"/"];
        if (![entryAbs hasPrefix:requiredPrefix] || ![[NSFileManager defaultManager] fileExistsAtPath:entryAbs]) {
            NSLog(@"[ASCPluginBridgeManager] Bridge entry missing or outside plugin root: %@", entryAbs);
            return;
        }

        // Runtime mode precedence: config.json `service.runtime` > payload `runtime` > "bundled"
        NSString *requestedRuntime = [cfgService[@"runtime"] isKindOfClass:[NSString class]] ? cfgService[@"runtime"] : nil;
        if (!requestedRuntime.length && [payload[@"runtime"] isKindOfClass:[NSString class]]) {
            requestedRuntime = payload[@"runtime"];
        }
        NSString *runtimeLabel = nil;
        NSString *nodePath = [ASCPluginBridgeManager resolveNodeBinaryForRuntimeMode:requestedRuntime
                                                                   outRuntimeLabel:&runtimeLabel];
        if (!nodePath.length) {
            return;
        }

        NSInteger port = 0;
        if ([cfgService[@"port"] respondsToSelector:@selector(integerValue)]) {
            port = [cfgService[@"port"] integerValue];
        } else if ([payload[@"port"] respondsToSelector:@selector(integerValue)]) {
            port = [payload[@"port"] integerValue];
        }

        NSDictionary *extraEnv = [cfgService[@"env"] isKindOfClass:[NSDictionary class]] ? cfgService[@"env"] : nil;

        ASCManagedPluginBridge *record = self.services[serviceId];
        if (!record) {
            record = [[ASCManagedPluginBridge alloc] init];
            record.serviceId = serviceId;
            self.services[serviceId] = record;
        }
        record.guid = guid;
        record.entryPath = entryAbs;
        record.workingDir = pluginRoot;
        record.runtimeMode = runtimeLabel ?: @"bundled";
        record.nodePath = nodePath;
        record.port = port;
        record.extraEnv = extraEnv;
        record.stopGeneration += 1; // cancel any pending idle stop

        if (senderId >= 0) {
            [record.activeViewIds addObject:@(senderId)];
        } else {
            [record.activeViewIds addObject:@(-1)];
        }

        if (!record.task || !record.task.isRunning) {
            record.consecutiveCrashes = 0;
            [self _launchRecordLocked:record];
        }
    });
}

- (void)stopServiceWithJson:(NSString *)jsonParam senderId:(NSInteger)senderId {
    NSDictionary *payload = [ASCPluginBridgeManager parseJsonObject:jsonParam];
    if (!payload) return;

    NSString *serviceId = [payload[@"id"] isKindOfClass:[NSString class]] ? payload[@"id"] : nil;
    if (!serviceId.length && [payload[@"guid"] isKindOfClass:[NSString class]]) {
        serviceId = [ASCPluginBridgeManager sanitizeIdentifier:payload[@"guid"]];
    }
    if (!serviceId.length) return;

    dispatch_async(self.queue, ^{
        ASCManagedPluginBridge *record = self.services[serviceId];
        if (!record) return;
        [record.activeViewIds removeObject:@(senderId >= 0 ? senderId : -1)];
        if (record.activeViewIds.count == 0) {
            [self _scheduleStopIfIdleLocked:record];
        }
    });
}

- (void)releaseAllForViewId:(NSInteger)senderId {
    if (senderId < 0) return;
    dispatch_async(self.queue, ^{
        NSNumber *key = @(senderId);
        for (ASCManagedPluginBridge *record in [self.services allValues]) {
            if ([record.activeViewIds containsObject:key]) {
                [record.activeViewIds removeObject:key];
                if (record.activeViewIds.count == 0) {
                    [self _scheduleStopIfIdleLocked:record];
                }
            }
        }
    });
}

- (void)stopAllServicesSynchronously {
    dispatch_sync(self.queue, ^{
        self.terminatingAll = YES;
        for (ASCManagedPluginBridge *record in [self.services allValues]) {
            [record.activeViewIds removeAllObjects];
            [self _terminateRecordLocked:record synchronous:YES];
        }
        [self.services removeAllObjects];
    });
}

- (NSString *)logPathForServiceId:(NSString *)serviceId {
    NSString *logsDir = [NSHomeDirectory() stringByAppendingPathComponent:@"Library/Logs"];
    NSString *fileName = [NSString stringWithFormat:@"mcallister-doc-center-bridge-%@.log",
                          [ASCPluginBridgeManager sanitizeIdentifier:serviceId]];
    return [logsDir stringByAppendingPathComponent:fileName];
}

- (NSArray<NSDictionary *> *)serviceStatusSnapshots {
    __block NSArray<NSDictionary *> *result = @[];
    dispatch_sync(self.queue, ^{
        NSArray<NSDictionary *> *defaults = @[
            @{ @"id": @"mail-radar", @"name": @"Mail Radar Bridge", @"port": @(8793), @"guid": @"{4C91B7E2-3A58-4D16-9F20-7E6B2C18A5D4}" },
            @{ @"id": @"shiptrack",  @"name": @"ShipTrack Bridge",  @"port": @(8791), @"guid": @"{8F4D2A19-6B3E-4C71-9E52-1D8A4F30C6B2}" },
        ];
        NSMutableArray<NSDictionary *> *out = [NSMutableArray array];
        NSMutableSet<NSString *> *seen = [NSMutableSet set];

        for (NSDictionary *def in defaults) {
            NSString *sid = def[@"id"];
            [seen addObject:sid];
            ASCManagedPluginBridge *rec = self.services[sid];
            BOOL running = (rec && rec.task && rec.task.isRunning);
            pid_t pid = running ? rec.task.processIdentifier : 0;
            NSInteger uptime = (running && rec.lastLaunchDate) ? (NSInteger)MAX(0, [[NSDate date] timeIntervalSinceDate:rec.lastLaunchDate]) : 0;
            NSInteger port = (rec && rec.port > 0) ? rec.port : [def[@"port"] integerValue];
            [out addObject:@{
                @"id": sid,
                @"name": def[@"name"],
                @"guid": rec.guid ?: def[@"guid"],
                @"running": @(running),
                @"pid": @(pid),
                @"port": @(port),
                @"uptimeSec": @(uptime),
                @"runtime": rec.runtimeMode ?: @"bundled",
                @"activeViews": @(rec ? rec.activeViewIds.count : 0),
                @"logPath": [self logPathForServiceId:sid],
            }];
        }

        for (NSString *sid in self.services) {
            if ([seen containsObject:sid]) continue;
            ASCManagedPluginBridge *rec = self.services[sid];
            BOOL running = (rec && rec.task && rec.task.isRunning);
            pid_t pid = running ? rec.task.processIdentifier : 0;
            NSInteger uptime = (running && rec.lastLaunchDate) ? (NSInteger)MAX(0, [[NSDate date] timeIntervalSinceDate:rec.lastLaunchDate]) : 0;
            [out addObject:@{
                @"id": sid,
                @"name": sid,
                @"guid": rec.guid ?: @"",
                @"running": @(running),
                @"pid": @(pid),
                @"port": @(rec.port),
                @"uptimeSec": @(uptime),
                @"runtime": rec.runtimeMode ?: @"bundled",
                @"activeViews": @(rec.activeViewIds.count),
                @"logPath": [self logPathForServiceId:sid],
            }];
        }
        result = [out copy];
    });
    return result;
}

- (void)restartServiceWithId:(NSString *)serviceId {
    if (!serviceId.length) return;
    dispatch_async(self.queue, ^{
        if (self.terminatingAll) return;
        ASCManagedPluginBridge *record = self.services[serviceId];
        if (!record) {
            // Allow manual start/restart from the Services menu even if no plugin tab has leased it yet.
            NSString *guid = nil;
            if ([serviceId isEqualToString:@"mail-radar"]) {
                guid = @"{4C91B7E2-3A58-4D16-9F20-7E6B2C18A5D4}";
            } else if ([serviceId isEqualToString:@"shiptrack"]) {
                guid = @"{8F4D2A19-6B3E-4C71-9E52-1D8A4F30C6B2}";
            }
            if (!guid.length) return;
            NSString *json = [NSString stringWithFormat:@"{\"id\":\"%@\",\"guid\":\"%@\"}", serviceId, guid];
            dispatch_async(dispatch_get_main_queue(), ^{
                [self startServiceWithJson:json senderId:-1];
            });
            return;
        }

        if (record.activeViewIds.count == 0) {
            [record.activeViewIds addObject:@(-1)];
        }
        record.stopGeneration += 1;
        record.consecutiveCrashes = 0;
        [self _terminateRecordLocked:record synchronous:YES];
        record.stopping = NO;
        [self _launchRecordLocked:record];
    });
}

@end
