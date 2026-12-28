/*
 * Copyright (C) Ascensio System SIA, 2009-2026
 *
 * This program is a free software product. You can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License (AGPL)
 * version 3 as published by the Free Software Foundation, together with the
 * additional terms provided in the LICENSE file.
 *
 * This program is distributed WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. For
 * details, see the GNU AGPL at: https://www.gnu.org/licenses/agpl-3.0.html
 *
 * You can contact Ascensio System SIA by email at info@onlyoffice.com
 * or by postal mail at 20A-6 Ernesta Birznieka-Upisha Street, Riga,
 * LV-1050, Latvia, European Union.
 *
 * The interactive user interfaces in modified versions of the Program
 * are required to display Appropriate Legal Notices in accordance with
 * Section 5 of the GNU AGPL version 3.
 *
 * No trademark rights are granted under this License.
 *
 * All non-code elements of the Product, including illustrations,
 * icon sets, and technical writing content, are licensed under the
 * Creative Commons Attribution-ShareAlike 4.0 International License:
 * https://creativecommons.org/licenses/by-sa/4.0/legalcode
 *
 * This license applies only to such non-code elements and does not
 * modify or replace the licensing terms applicable to the Program's
 * source code, which remains licensed under the GNU Affero General
 * Public License v3.
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

//
//  AppDelegate.m
//  ONLYOFFICE
//
//  Created by Alexander Yuzhin on 9/7/15.
//  Copyright (c) 2015 Ascensio System SIA. All rights reserved.
//

#import "AppDelegate.h"
#import "ASCApplicationManager.h"
#import "ASCConstants.h"
#import "ASCSavePanelWithFormatController.h"
#import "ASCCertificatePreviewController.h"
#import "ASCCertificateQLPreviewController.h"
#import "ASCTitleWindowController.h"
#import "ASCCommonViewController.h"
#import "ASCEditorWindowController.h"
#import "ASCEditorWindow.h"
#import "ASCTitleWindow.h"
#import "ASCAboutController.h"
#import "ASCSharedSettings.h"
#import "ASCTabView.h"
#import "NSString+Extensions.h"
#import "NSCefView.h"
#import "ASCHelper.h"
#import "ASCLinguist.h"
#import "AnalyticsHelper.h"
#import "ASCExternalController.h"
#import "ASCEditorJSVariables.h"
#import "ASCThemesController.h"
#import "ASCPluginBridgeManager.h"
#import "ASCEventsController.h"
#import "NSAlert+SynchronousSheet.h"
#import "NSString+Extensions.h"
#import "NSDictionary+Extensions.h"
#import "PureLayout.h"
#import "ascprinter.h"

#ifdef USE_ADDON_MODE
# import "ASCAddonManager.h"
# import "ASCUpgradeController.h"
#endif

#ifndef _MAS
    #import "PFMoveApplication.h"
#endif

@interface AppDelegate () <NSMenuDelegate> {
    ASCPrinterContext * m_pContext;
    NSTimer *dropTimer;
    NSPoint lastCursorPos;
}
@property (weak) IBOutlet NSMenuItem *updateMenuItem;
@property (weak) IBOutlet NSMenuItem *eulaMenuItem;
@property (nonatomic, strong) NSMenu *servicesStatusMenu;
@property (nonatomic, weak) NSWindow *dropEditorWindow;
@property (nonatomic, assign) BOOL terminationAlreadyHandled;
@property (nonatomic, assign) BOOL hasFilesToOpenOnLaunch;
@property (nonatomic, assign) BOOL terminationDialogPending;
@property (nonatomic, assign) BOOL needsRestart;
#ifdef USE_ADDON_MODE
@property (nonatomic, assign) BOOL upgradeInProgress;
@property (nonatomic, weak) ASCUpgradeController *upgradeController;
- (void)showUpgradeDialog:(NSWindow *)parentWindow page:(ASCUpgradePage)page;
#endif
@end

@implementation AppDelegate

- (void)loadDocumentFormats {
    NSMutableArray *words = [NSMutableArray array];
    NSMutableArray *cells = [NSMutableArray array];
    NSMutableArray *slides = [NSMutableArray array];
    NSMutableArray *pdfs = [NSMutableArray array];
    NSMutableArray *draws = [NSMutableArray array];

    NSString *jsonPath = [[NSBundle mainBundle] pathForResource:@"onlyoffice-docs-formats" ofType:@"json" inDirectory:@"converter"];
    if (jsonPath) {
        NSData *data = [NSData dataWithContentsOfFile:jsonPath];
        if (data) {
            NSError *error = nil;
            id json = [NSJSONSerialization JSONObjectWithData:data options:0 error:&error];
            if (!error && [json isKindOfClass:[NSArray class]]) {

                NSString *name;
                NSString *type;
                for (NSDictionary *entry in (NSArray *)json) {
                    name = entry[@"name"];
                    type = entry[@"type"];
                    if (!name || !type) continue;
                    else if ([type isEqualToString:@"word"]) [words addObject:name];
                    else if ([type isEqualToString:@"cell"]) [cells addObject:name];
                    else if ([type isEqualToString:@"slide"]) [slides addObject:name];
                    else if ([type isEqualToString:@"pdf"]) [pdfs addObject:name];
                    else if ([type isEqualToString:@"diagram"]) [draws addObject:name];
                }
            }
        }
    }

    self.wordFormats = words.count ? [words copy] : [ASCConstants documents];
    self.cellFormats = cells.count ? [cells copy] : [ASCConstants spreadsheets];
    self.slideFormats = slides.count ? [slides copy] : [ASCConstants presentations];
    self.crossFormats = slides.count ? [pdfs copy] : [NSMutableArray new];
    self.diagramFormats = draws.count ? [draws copy] : [ASCConstants draws];
}

- (void)applicationDidFinishLaunching:(NSNotification *)aNotification {
    // Insert code here to initialize your application
    
    if (@available(macOS 10.12, *)) {
        [NSWindow setAllowsAutomaticWindowTabbing:NO];
    }
    
    self.editorWindowControllers = [NSMutableArray array];
    
    [self loadDocumentFormats];
    [self updateAppAppearance];
    
#ifndef _MAS
    if (!getenv("DOC_CENTER_SKIP_MOVE")) {
        PFMoveToApplicationsFolderIfNecessary();
    }
#endif
    
    // Remove 'Start Dictation' and 'Special Characters' from menu
    [[NSUserDefaults standardUserDefaults] setBool:YES forKey:@"NSDisabledDictationMenuItem"];
    [[NSUserDefaults standardUserDefaults] setBool:NO forKey:@"NSDisabledCharacterPaletteMenuItem"];
    [[NSUserDefaults standardUserDefaults] synchronize];
    
    
    void (^addObserverFor)(_Nullable NSNotificationName, SEL) = ^(_Nullable NSNotificationName name, SEL selector) {
        [[NSNotificationCenter defaultCenter] addObserver:self
                                                 selector:selector
                                                     name:name
                                                   object:nil];
    };
    
    addObserverFor(ASCEventNameChangedUITheme, @selector(onUIThemeChanged:));
    addObserverFor(ASCEventNameChangedSystemTheme, @selector(onSystemThemeChanged:));
    addObserverFor(@"DCAppearanceDidChangeNotification", @selector(onWoAppearanceChanged:));
    addObserverFor(CEFEventNameCreateTab, @selector(onCEFCreateTab:));
    addObserverFor(CEFEventNameStartSaveDialog, @selector(onCEFStartSave:));
    addObserverFor(CEFEventNameSaveLocal, @selector(onCEFSaveLocalFile:));
    addObserverFor(CEFEventNameOpenLocalFile, @selector(onCEFOnOpenLocalFile:));
    addObserverFor(CEFEventNameEditorEvent, @selector(onCEFEditorEvent:));
    addObserverFor(CEFEventNameWebAppsFeatures, @selector(onCEFWebAppsFeatures:));
    addObserverFor(CEFEventNameOpenImage, @selector(onCEFOpenLocalImage:));
    addObserverFor(CEFEventNameOpenFileDialog, @selector(onCEFOpenFileDialog:));
    addObserverFor(CEFEventNameFileInFinder, @selector(onCEFFileInFinder:));
    addObserverFor(CEFEventNameCertificatePreview, @selector(onCEFCertificatePreview:));
    addObserverFor(CEFEventNameEditorDocumentReady, @selector(onCEFEditorDocumentReady:));
    addObserverFor(CEFEventNameKeyboardDown, @selector(onCEFKeyDown:));
    addObserverFor(CEFEventNameSaveBeforSign, @selector(onCEFSaveBeforeSign:));
    addObserverFor(CEFEventNamePrintDialog, @selector(onCEFOnBeforePrintEnd:));
    addObserverFor(ASCEventNameRecoveryFiles, @selector(onRecoveryFiles:));
    addObserverFor(ASCEventNameEditorWindowMoving, @selector(onEditorWindowMoving:));
    addObserverFor(ASCEventNameEditorWindowEndMoving, @selector(onEditorWindowEndMoving:));
    addObserverFor(ASCEventNameSettingsNeedRestart, @selector(onSettingsNeedRestart:));

#ifdef USE_ADDON_MODE
    addObserverFor(ASCAddonManagerUninstallFinishedNotification, @selector(onAddonUninstallFinished:));
    addObserverFor(CEFEventNameAddonInstallation, @selector(onCEFAddonInstalling:));
#endif
    addObserverFor(CEFEventNameAddonAction, @selector(onCEFAddonAction:));
    addObserverFor(CEFEventNameStartPageReady, @selector(onStartPageReady:));

    // Google Analytics

#ifdef _PRODUCT_ONLYOFFICE
//    [[AnalyticsHelper sharedInstance] beginPeriodicReportingWithAccount:@"UA-XXXXXXXXX-1"
//                                                                   name:@"ONLYOFFICE"
//                                                                version:[[[NSBundle mainBundle] infoDictionary] objectForKey:@"CFBundleShortVersionString"]];
#endif
    
    
//    // Hotkey conflict resolve
//    [NSEvent addLocalMonitorForEventsMatchingMask:NSKeyDownMask handler:^NSEvent * _Nullable(NSEvent * _Nonnull event) {
//        NSEventModifierFlags flags = [event modifierFlags] & NSDeviceIndependentModifierFlagsMask;
//        if((flags - (NSShiftKeyMask | NSControlKeyMask) == 0) && ([event keyCode] == 2)) { // Shift+Ctrl+D
//            //
//        }
//        
//        return event;
//    }];

    NSArray * arguments = [[NSProcessInfo processInfo] arguments];
    NSArray * keysCreateNew{@[@"word",@"cell",@"slide",@"form"]};
    for (NSString * arg in arguments) {
        if ( [arg hasPrefix:@"--new:"] || [arg hasPrefix:@"--new="] ) {
            NSString * param = [arg substringFromIndex:6];

            if ( [keysCreateNew containsObject:param] ) {
                self.hasFilesToOpenOnLaunch = YES;
                
                [[NSNotificationCenter defaultCenter] postNotificationName:CEFEventNameCreateTab
                                                                    object:nil
                                                                  userInfo:@{ @"action"  : @(ASCTabActionCreateLocalFile),
                                                                              @"type"    : param,
                                                                              @"active"  : @(YES) }];
            }
        } else if ([arg isEqualToString:@"--lock-portals"]) {
            [[NSUserDefaults standardUserDefaults] setBool:YES forKey:ASCUserLockPageConnections];
        } else if ([arg isEqualToString:@"--unlock-portals"]) {
            [[NSUserDefaults standardUserDefaults] removeObjectForKey:ASCUserLockPageConnections];
        }
    }
    
    if (!self.hasFilesToOpenOnLaunch) {
        [self presentMainWindow];
    }

    // Configure native macOS menu polish: hide disabled Sparkle update item, normalize Redo (Cmd+Shift+Z),
    // add Tab/Finder shortcuts, and install dynamic Services menu for embedded Mail/ShipTrack bridges.
    [self setupDocCenterNativeMenus];

    // Restore previously open local documents when launched directly (not via double-clicking a specific file).
    NSUserDefaults *defaults = [NSUserDefaults standardUserDefaults];
    if ([defaults objectForKey:@"DC_RestoreLastSession"] == nil) {
        [defaults setBool:YES forKey:@"DC_RestoreLastSession"];
    }
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.45 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
        if (!self.hasFilesToOpenOnLaunch && [[NSUserDefaults standardUserDefaults] boolForKey:@"DC_RestoreLastSession"]) {
            [self restoreLastSessionDocuments];
        }
    });
}

static void dcClearMenuKeyEquivalentsRecursively(NSMenu *menu) {
    if (!menu) return;
    for (NSMenuItem *mi in menu.itemArray) {
        if (mi.keyEquivalent.length > 0) {
            mi.keyEquivalent = @"";
            mi.keyEquivalentModifierMask = 0;
        }
        if (mi.submenu) {
            dcClearMenuKeyEquivalentsRecursively(mi.submenu);
        }
    }
}

- (void)setupDocCenterNativeMenus {
    if (self.updateMenuItem) {
        // Clear Cmd+U before hiding so AppKit never steals Underline (Cmd+U)
        self.updateMenuItem.keyEquivalent = @"";
        self.updateMenuItem.keyEquivalentModifierMask = 0;
        [self.updateMenuItem setHidden:YES];
    }

    NSMenu *mainMenu = [NSApp mainMenu];
    if (!mainMenu) return;

    // 1. Resolve all macOS native menu shortcut conflicts against MS Office for Mac:
    //    - Normalize Edit -> Redo to Cmd+Shift+Z (leaving Cmd+Y free for sdkjs Redo too)
    //    - Strip dead AppKit Format / Edit->Find / Edit->Spelling / Page Setup / Show Toolbar shortcuts
    //      that otherwise steal Cmd+U, Cmd+T, Cmd+;, Cmd+:, Cmd+E, Cmd+J, Cmd+G, Cmd+Shift+C, Cmd+Shift+P, Cmd+Opt+T
    NSMenuItem *helpTopItem = nil;
    for (NSMenuItem *topItem in mainMenu.itemArray) {
        NSMenu *sub = topItem.submenu;
        if (!sub) continue;
        NSString *topTitle = [topItem.title lowercaseString] ?: @"";
        if ([topTitle isEqualToString:@"format"] || [topTitle isEqualToString:@"格式"]) {
            dcClearMenuKeyEquivalentsRecursively(sub);
            topItem.hidden = YES;
            continue;
        }
        if ([topTitle isEqualToString:@"help"] || [topTitle isEqualToString:@"帮助"]) {
            helpTopItem = topItem;
        }
        for (NSMenuItem *mi in sub.itemArray) {
            NSString *t = [mi.title lowercaseString] ?: @"";
            if (mi.action == @selector(redo:) || [[mi.keyEquivalent lowercaseString] isEqualToString:@"y"]) {
                if (mi.action == @selector(redo:) || [t containsString:@"redo"] || [mi.title containsString:@"重做"]) {
                    mi.keyEquivalent = @"Z";
                    mi.keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagShift;
                }
            } else if (mi.action == @selector(runPageLayout:) ||
                       mi.action == @selector(pasteAsPlainText:)) {
                mi.keyEquivalent = @"";
                mi.keyEquivalentModifierMask = 0;
            } else if (mi.action == @selector(toggleToolbarShown:)) {
                mi.keyEquivalent = @"";
                mi.keyEquivalentModifierMask = 0;
                mi.hidden = YES;
            } else if (mi.submenu && ([t containsString:@"find"] || [mi.title containsString:@"查找"] ||
                                      [t containsString:@"spelling"] || [mi.title containsString:@"拼写"])) {
                dcClearMenuKeyEquivalentsRecursively(mi.submenu);
            }
        }
    }

    // 2. Append macOS Tab & Session items into Window menu (zero conflict with MS Office)
    NSMenuItem *windowTopItem = nil;
    NSInteger windowIndex = -1;
    for (NSInteger i = 0; i < (NSInteger)mainMenu.itemArray.count; i++) {
        NSMenuItem *it = mainMenu.itemArray[i];
        if (it.submenu && (it.submenu == [NSApp windowsMenu] || [it.title isEqualToString:@"Window"] || [it.title isEqualToString:@"窗口"])) {
            windowTopItem = it;
            windowIndex = i;
            break;
        }
    }
    if (windowTopItem.submenu) {
        NSMenu *winMenu = windowTopItem.submenu;
        [winMenu addItem:[NSMenuItem separatorItem]];

        NSMenuItem *prevTab = [[NSMenuItem alloc] initWithTitle:@"上一标签页" action:@selector(onMenuPreviousTab:) keyEquivalent:@"["];
        prevTab.keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagShift;
        prevTab.target = self;
        [winMenu addItem:prevTab];

        NSMenuItem *nextTab = [[NSMenuItem alloc] initWithTitle:@"下一标签页" action:@selector(onMenuNextTab:) keyEquivalent:@"]"];
        nextTab.keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagShift;
        nextTab.target = self;
        [winMenu addItem:nextTab];

        NSMenuItem *reopenTab = [[NSMenuItem alloc] initWithTitle:@"重新打开关闭的标签页" action:@selector(onMenuReopenClosedTab:) keyEquivalent:@"T"];
        reopenTab.keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagShift;
        reopenTab.target = self;
        [winMenu addItem:reopenTab];

        // Use Ctrl+Cmd+R instead of Cmd+Shift+R so Excel Fill Right / Table Summary Row is never shadowed
        NSMenuItem *revealItem = [[NSMenuItem alloc] initWithTitle:@"在访达中显示当前文件" action:@selector(onMenuRevealInFinder:) keyEquivalent:@"r"];
        revealItem.keyEquivalentModifierMask = NSEventModifierFlagControl | NSEventModifierFlagCommand;
        revealItem.target = self;
        [winMenu addItem:revealItem];

        [winMenu addItem:[NSMenuItem separatorItem]];

        NSMenuItem *restoreToggle = [[NSMenuItem alloc] initWithTitle:@"启动时恢复上次打开的文档" action:@selector(onMenuToggleRestoreSession:) keyEquivalent:@""];
        restoreToggle.target = self;
        [winMenu addItem:restoreToggle];
    }

    // 3. Add Keyboard Shortcuts cheat sheet (Cmd+/) in Help menu matching Weather Observatory
    if (helpTopItem.submenu) {
        NSMenuItem *scItem = [[NSMenuItem alloc] initWithTitle:@"键盘快捷键" action:@selector(onMenuShowShortcuts:) keyEquivalent:@"/"];
        scItem.keyEquivalentModifierMask = NSEventModifierFlagCommand;
        scItem.target = self;
        [helpTopItem.submenu insertItem:scItem atIndex:0];
        [helpTopItem.submenu insertItem:[NSMenuItem separatorItem] atIndex:1];
    }

    // 3. Install top-level Services menu for Mail Radar (8793) & ShipTrack (8791) embedded bridges
    if (!self.servicesStatusMenu) {
        NSMenu *svcMenu = [[NSMenu alloc] initWithTitle:@"服务"];
        svcMenu.delegate = self;
        svcMenu.autoenablesItems = NO;
        self.servicesStatusMenu = svcMenu;

        NSMenuItem *svcTop = [[NSMenuItem alloc] initWithTitle:@"服务" action:nil keyEquivalent:@""];
        svcTop.submenu = svcMenu;
        NSInteger insertIdx = (windowIndex >= 0) ? windowIndex : MAX(0, (NSInteger)mainMenu.itemArray.count - 1);
        [mainMenu insertItem:svcTop atIndex:insertIdx];
    }
}

- (void)menuNeedsUpdate:(NSMenu *)menu {
    if (menu != self.servicesStatusMenu) return;
    [menu removeAllItems];

    NSArray<NSDictionary *> *snaps = [[ASCPluginBridgeManager sharedInstance] serviceStatusSnapshots];
    for (NSUInteger idx = 0; idx < snaps.count; idx++) {
        NSDictionary *info = snaps[idx];
        NSString *sid = info[@"id"] ?: @"";
        NSString *name = info[@"name"] ?: sid;
        BOOL running = [info[@"running"] boolValue];
        NSInteger pid = [info[@"pid"] integerValue];
        NSInteger port = [info[@"port"] integerValue];
        NSInteger uptimeSec = [info[@"uptimeSec"] integerValue];

        NSString *uptimeStr = @"";
        if (running) {
            if (uptimeSec >= 3600) {
                uptimeStr = [NSString stringWithFormat:@" · 运行 %ldh%ldm", (long)(uptimeSec / 3600), (long)((uptimeSec % 3600) / 60)];
            } else if (uptimeSec >= 60) {
                uptimeStr = [NSString stringWithFormat:@" · 运行 %ldm", (long)(uptimeSec / 60)];
            } else {
                uptimeStr = [NSString stringWithFormat:@" · 运行 %lds", (long)uptimeSec];
            }
        }
        NSString *statusTitle = running
            ? [NSString stringWithFormat:@"● %@ (:%ld) — PID %ld%@", name, (long)port, (long)pid, uptimeStr]
            : [NSString stringWithFormat:@"○ %@ (:%ld) — 未运行", name, (long)port];
        NSMenuItem *statusItem = [[NSMenuItem alloc] initWithTitle:statusTitle action:nil keyEquivalent:@""];
        statusItem.enabled = NO;
        [menu addItem:statusItem];

        NSMenuItem *restartItem = [[NSMenuItem alloc] initWithTitle:[NSString stringWithFormat:@"   重启 %@", name]
                                                             action:@selector(onMenuRestartBridgeService:)
                                                      keyEquivalent:@""];
        restartItem.target = self;
        restartItem.representedObject = sid;
        restartItem.enabled = YES;
        [menu addItem:restartItem];

        NSMenuItem *logItem = [[NSMenuItem alloc] initWithTitle:[NSString stringWithFormat:@"   查看 %@ 日志", name]
                                                         action:@selector(onMenuOpenBridgeLog:)
                                                  keyEquivalent:@""];
        logItem.target = self;
        logItem.representedObject = sid;
        logItem.enabled = YES;
        [menu addItem:logItem];

        if (idx + 1 < snaps.count) {
            [menu addItem:[NSMenuItem separatorItem]];
        }
    }

    [menu addItem:[NSMenuItem separatorItem]];
    NSMenuItem *logsDirItem = [[NSMenuItem alloc] initWithTitle:@"在访达中打开日志目录"
                                                         action:@selector(onMenuOpenBridgeLogsFolder:)
                                                  keyEquivalent:@""];
    logsDirItem.target = self;
    logsDirItem.enabled = YES;
    [menu addItem:logsDirItem];
}

- (void)onMenuRestartBridgeService:(NSMenuItem *)sender {
    NSString *sid = [sender.representedObject isKindOfClass:[NSString class]] ? sender.representedObject : nil;
    if (sid.length) {
        [[ASCPluginBridgeManager sharedInstance] restartServiceWithId:sid];
    }
}

- (void)onMenuOpenBridgeLog:(NSMenuItem *)sender {
    NSString *sid = [sender.representedObject isKindOfClass:[NSString class]] ? sender.representedObject : nil;
    if (!sid.length) return;
    NSString *logPath = [[ASCPluginBridgeManager sharedInstance] logPathForServiceId:sid];
    if ([[NSFileManager defaultManager] fileExistsAtPath:logPath]) {
        [[NSWorkspace sharedWorkspace] openURL:[NSURL fileURLWithPath:logPath]];
    } else {
        NSString *logsDir = [logPath stringByDeletingLastPathComponent];
        [[NSWorkspace sharedWorkspace] openURL:[NSURL fileURLWithPath:logsDir]];
    }
}

- (void)onMenuOpenBridgeLogsFolder:(NSMenuItem *)sender {
    NSString *logsDir = [NSHomeDirectory() stringByAppendingPathComponent:@"Library/Logs"];
    [[NSWorkspace sharedWorkspace] openURL:[NSURL fileURLWithPath:logsDir]];
}

- (ASCCommonViewController *)_mainCommonController {
    NSWindow *mainWin = [self getMainWindow];
    if (mainWin && [mainWin.contentViewController isKindOfClass:[ASCCommonViewController class]]) {
        return (ASCCommonViewController *)mainWin.contentViewController;
    }
    return nil;
}

- (void)onMenuPreviousTab:(NSMenuItem *)sender {
    [[self _mainCommonController].tabsControl selectPreviouseTab];
}

- (void)onMenuNextTab:(NSMenuItem *)sender {
    [[self _mainCommonController].tabsControl selectNextTab];
}

- (void)onMenuReopenClosedTab:(NSMenuItem *)sender {
    [[self _mainCommonController] reopenLastClosedTab];
}

- (void)onMenuRevealInFinder:(NSMenuItem *)sender {
    NSWindow *keyWindow = [NSApp keyWindow];
    if ([keyWindow isKindOfClass:[ASCEditorWindow class]]) {
        ASCEditorWindowController *ewc = (ASCEditorWindowController *)keyWindow.windowController;
        if ([ewc respondsToSelector:@selector(menuShowInFolder:)]) {
            [ewc performSelector:@selector(menuShowInFolder:) withObject:sender];
            return;
        }
    }
    [[self _mainCommonController] revealActiveFileInFinder];
}

- (void)onMenuShowShortcuts:(NSMenuItem *)sender {
    NSCefView *cefView = [self cefViewFromKeyWindow];
    if (cefView) {
        [cefView sendCommand:@"doccenter:shortcuts:toggle" withParam:@""];
        return;
    }
    [[self _mainCommonController] toggleStartPageShortcutsOverlay];
}

- (void)onMenuToggleRestoreSession:(NSMenuItem *)sender {
    NSUserDefaults *defaults = [NSUserDefaults standardUserDefaults];
    BOOL current = [defaults boolForKey:@"DC_RestoreLastSession"];
    [defaults setBool:!current forKey:@"DC_RestoreLastSession"];
    [defaults synchronize];
}

- (void)onMenuOpenDockRecent:(NSMenuItem *)sender {
    NSString *path = [sender.representedObject isKindOfClass:[NSString class]] ? sender.representedObject : nil;
    if (!path.length || ![[NSFileManager defaultManager] fileExistsAtPath:path]) return;
    [self presentMainWindow];
    [[NSNotificationCenter defaultCenter] postNotificationName:CEFEventNameCreateTab
                                                        object:nil
                                                      userInfo:@{
                                                          @"action": @(ASCTabActionOpenLocalFile),
                                                          @"path": path,
                                                          @"active": @(YES),
                                                          @"external": @(YES)
                                                      }];
}

- (void)saveCurrentSessionDocuments {
    NSMutableArray<NSString *> *paths = [NSMutableArray array];
    ASCCommonViewController *ctrl = [self _mainCommonController];
    if (ctrl) {
        for (NSString *p in [ctrl openLocalFilePaths]) {
            if (p.length && ![paths containsObject:p]) [paths addObject:p];
        }
    }
    for (ASCEditorWindowController *ewc in self.editorWindowControllers) {
        if ([ewc respondsToSelector:@selector(documentFilePath)]) {
            NSString *p = [ewc performSelector:@selector(documentFilePath)];
            if ([p isKindOfClass:[NSString class]] && p.length && [[NSFileManager defaultManager] fileExistsAtPath:p] && ![paths containsObject:p]) {
                [paths addObject:p];
            }
        }
    }
    [[NSUserDefaults standardUserDefaults] setObject:paths forKey:@"DC_LastOpenDocuments"];
    [[NSUserDefaults standardUserDefaults] synchronize];
}

- (void)restoreLastSessionDocuments {
    NSArray<NSString *> *saved = [[NSUserDefaults standardUserDefaults] stringArrayForKey:@"DC_LastOpenDocuments"];
    if (saved.count == 0) return;
    ASCCommonViewController *ctrl = [self _mainCommonController];
    if (ctrl && ctrl.tabsControl.tabs.count > 0) return;

    NSMutableArray<NSString *> *valid = [NSMutableArray array];
    for (NSString *p in saved) {
        if (p.length && [[NSFileManager defaultManager] fileExistsAtPath:p]) {
            [valid addObject:p];
        }
    }
    if (valid.count == 0) return;
    [self presentMainWindow];
    for (NSUInteger i = 0; i < valid.count; i++) {
        [[NSNotificationCenter defaultCenter] postNotificationName:CEFEventNameCreateTab
                                                            object:nil
                                                          userInfo:@{
                                                              @"action": @(ASCTabActionOpenLocalFile),
                                                              @"path": valid[i],
                                                              @"active": @(i == valid.count - 1),
                                                              @"external": @(YES)
                                                          }];
    }
}

/// If your delegate implements this method, AppKit does not call the application(_:openFile:)
/// or application(_:openFiles:) methods.
- (void)application:(NSApplication *)application openURLs:(NSArray<NSURL *> *)urls {

    /// Handle links
    
    NSMutableArray<NSURL *> * openLinks = @[].mutableCopy;
    
    [urls enumerateObjectsUsingBlock:^(NSURL * _Nonnull obj, NSUInteger idx, BOOL * _Nonnull stop) {
        if ([obj.scheme isEqualToString:kSchemeApp]) {
            NSString * strLink = [obj.absoluteString stringByRemovingPercentEncoding];
            
            NSString * actionSelectPanel = [NSString stringWithFormat:@"%@://%@|", kSchemeApp, @"action|panel"];
            NSString * actionInstallPlugin = [NSString stringWithFormat:@"%@://%@|", kSchemeApp, @"action|install-plugin"];
            NSString * appCommand = [NSString stringWithFormat:@"%@://%@|", kSchemeApp, @"command/"];
            if ( [strLink hasPrefix:actionSelectPanel] ) {
                NSString * panelName = [strLink substringFromIndex:actionSelectPanel.length];
                
                if ( panelName.length ) {
                    NSEditorApi::CAscExecCommandJS * pCommand = new NSEditorApi::CAscExecCommandJS;
                    pCommand->put_Command(L"panel:select");
                    pCommand->put_Param([panelName stdwstring]);

                    NSEditorApi::CAscMenuEvent* pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_EXECUTE_COMMAND_JS);
                    pEvent->m_pData = pCommand;

                    CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
                    appManager->SetEventToAllMainWindows(pEvent);
                }
            } else
            if ( [strLink hasPrefix:actionInstallPlugin] ) {
                NSString * pluginName = [strLink substringFromIndex:actionInstallPlugin.length];

                CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
                appManager->InstallPluginFromStore([pluginName stdwstring]);
            } else
            if ( [strLink hasPrefix:appCommand] ) {
                NSString * cmd = [strLink substringFromIndex:appCommand.length];

                CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
                appManager->CallCommand([cmd stdwstring]);
            } else {
                [openLinks addObject:obj];
            }
        }
    }];
    
    if (openLinks.count > 0) {
        if (NSArray<NSURL *> * storedAppLinks = [[ASCSharedSettings sharedInstance] settingByKey:kSettingsOpenAppLinks]) {
            NSMutableArray * extendArrayLinks = [storedAppLinks mutableCopy];
            [extendArrayLinks addObjectsFromArray:openLinks];
            [[ASCSharedSettings sharedInstance] setSetting:extendArrayLinks forKey:kSettingsOpenAppLinks];
        } else {
            [[ASCSharedSettings sharedInstance] setSetting:openLinks forKey:kSettingsOpenAppLinks];
        }
        
        [[NSNotificationCenter defaultCenter] postNotificationName:ASCEventNameOpenAppLinks
                                                            object:[[ASCSharedSettings sharedInstance] settingByKey:kSettingsOpenAppLinks]
                                                          userInfo:nil];
    }
    
    /// Handle files
    
    NSMutableArray<NSString *> * fileNames = @[].mutableCopy;
    
    for (NSURL * url in urls) {
        if ([url isFileURL]) {
            [fileNames addObject:[url path]];
        }
    }
    
    [self application:application openFiles:fileNames];
}

- (BOOL)application:(NSApplication *)sender openFile:(NSString *)filename {
    return YES;
}

- (void)application:(NSApplication *)sender openFiles:(NSArray<NSString *> *)filenames {
    id <ASCExternalDelegate> externalDelegate = [[ASCExternalController shared] delegate];

    if (externalDelegate && [externalDelegate respondsToSelector:@selector(onShouldOpenFile:)]) {
        NSMutableArray<NSString *> * processedFileList = [NSMutableArray array];

        for (NSString * filePath in filenames) {
            if ([externalDelegate onShouldOpenFile:filePath]) {
                [processedFileList addObject:filePath];
            }
        }

        filenames = processedFileList;
    }

    if (filenames.count > 0) {
        self.hasFilesToOpenOnLaunch = YES;
    }

    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 0.1 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{
        for (NSString * filePath in filenames) {
            [[NSNotificationCenter defaultCenter] postNotificationName:CEFEventNameCreateTab
                                                                object:nil
                                                              userInfo:@{
                                                                         @"action"  : @(ASCTabActionOpenLocalFile),
                                                                         @"path"    : filePath,
                                                                         @"active"  : @(YES),
                                                                         @"external": @(YES)
                                                                         }];
        }
    });
}

-(NSMenu *)applicationDockMenu:(NSApplication *)sender {
    NSMenu * menu = [[NSMenu alloc] initWithTitle:@"dockNewMenu"];

    NSString * item_text = NSLocalizedStringWithDefaultValue(@"new-document", @"Localizable", [NSBundle mainBundle], @"New Document", nil);
    NSMenuItem *
    itemNewDoc = [[NSMenuItem alloc] initWithTitle:item_text
                                            action:@selector(onMenuNew:)
                                     keyEquivalent:@""];
    [itemNewDoc setTag: 0];
    [menu addItem: itemNewDoc];
    
    item_text = NSLocalizedStringWithDefaultValue(@"new-spreadsheet", @"Localizable", [NSBundle mainBundle], @"New Spreadsheet", nil);
    itemNewDoc = [[NSMenuItem alloc] initWithTitle:item_text
                                            action:@selector(onMenuNew:)
                                     keyEquivalent:@""];
    [itemNewDoc setTag: 2];
    [menu addItem: itemNewDoc];
    
    item_text = NSLocalizedStringWithDefaultValue(@"new-presentation", @"Localizable", [NSBundle mainBundle], @"New Presentation", nil);
    itemNewDoc = [[NSMenuItem alloc] initWithTitle:item_text
                                            action:@selector(onMenuNew:)
                                     keyEquivalent:@""];
    [itemNewDoc setTag: 1];
    [menu addItem: itemNewDoc];
    
    item_text = NSLocalizedStringWithDefaultValue(@"new-pdfform", @"Localizable", [NSBundle mainBundle], @"New PDF Form", nil);
    itemNewDoc = [[NSMenuItem alloc] initWithTitle:item_text
                                            action:@selector(onMenuNew:)
                                     keyEquivalent:@""];
    [itemNewDoc setTag: 3];
    [menu addItem: itemNewDoc];

    // Append recent existing local documents for 1-click Dock access
    NSMutableArray<NSString *> *recentPaths = [NSMutableArray array];
    NSArray<NSString *> *storedRecent = [[NSUserDefaults standardUserDefaults] stringArrayForKey:@"DC_RecentDocumentPaths"] ?: @[];
    for (NSString *p in storedRecent) {
        if (p.length && [[NSFileManager defaultManager] fileExistsAtPath:p] && ![recentPaths containsObject:p]) {
            [recentPaths addObject:p];
        }
        if (recentPaths.count >= 6) break;
    }
    if (recentPaths.count < 6) {
        for (NSURL *u in [[NSDocumentController sharedDocumentController] recentDocumentURLs]) {
            NSString *p = u.isFileURL ? u.path : nil;
            if (p.length && [[NSFileManager defaultManager] fileExistsAtPath:p] && ![recentPaths containsObject:p]) {
                [recentPaths addObject:p];
            }
            if (recentPaths.count >= 6) break;
        }
    }
    if (recentPaths.count > 0) {
        [menu addItem:[NSMenuItem separatorItem]];
        NSMenuItem *hdr = [[NSMenuItem alloc] initWithTitle:@"最近打开的文档" action:nil keyEquivalent:@""];
        hdr.enabled = NO;
        [menu addItem:hdr];
        for (NSString *p in recentPaths) {
            NSMenuItem *ri = [[NSMenuItem alloc] initWithTitle:[p lastPathComponent]
                                                        action:@selector(onMenuOpenDockRecent:)
                                                 keyEquivalent:@""];
            ri.target = self;
            ri.representedObject = p;
            [menu addItem:ri];
        }
    }

    return menu;
}

- (void)applicationWillTerminate:(NSNotification *)aNotification {
    // Insert code here to tear down your application
    [[ASCPluginBridgeManager sharedInstance] stopAllServicesSynchronously];

#ifdef _PRODUCT_ONLYOFFICE
    [[AnalyticsHelper sharedInstance] handleApplicationWillClose];
    [[NSUserDefaults standardUserDefaults] synchronize];
#endif
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)theApplication {
    return YES;
}

- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication *)theApplication {
    if (self.terminationAlreadyHandled) {
        return NSTerminateNow;
    }
    
    if (self.terminationDialogPending) {
        return NSTerminateCancel;
    }
    
    if (![self shouldTerminateApplication])
        return NSTerminateCancel;
    
    [self saveCurrentSessionDocuments];
    self.terminationAlreadyHandled = YES;
    [[ASCPluginBridgeManager sharedInstance] stopAllServicesSynchronously];
    if (self.needsRestart) {
        [ASCHelper restartApp];
    }
    return NSTerminateNow;
}

- (BOOL)preferOpenEditorWindow {
    CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
    auto mode = appManager->GetUserSettings()->Get(L"editor-window-mode");
    return (mode == L"1") ? YES : NO;
}

- (BOOL)shouldTerminateApplication {
    NSInteger unsaved = 0;
    NSMutableArray * locked_uuids = [NSMutableArray array];
    
    ASCCommonViewController * controller = nil;
    for (NSWindow *window in [NSApp windows]) {
        if ([window isKindOfClass:[ASCTitleWindow class]]) {
            controller = (ASCCommonViewController *)window.contentViewController;
            for (ASCTabView * tab in controller.tabsControl.tabs) {
                if (NSCefView * cefView = [controller cefViewWithTab:tab]) {
                    if ([cefView.data hasChanges]) {
                        unsaved++;
                    }
                    
                    // Blockchain check
                    if ([cefView checkCloudCryptoNeedBuild]) {
                        self.waitingForTerminateApp = YES;
                        return NO;
                    } else {
                        if ([cefView isSaveLocked]) {
                            unsaved++;
                            [locked_uuids addObject:tab.uuid];
                        }
                    }
                }
            }
        } else
        if ([window isKindOfClass:[ASCEditorWindow class]]) {
            ASCEditorWindow *editor = (ASCEditorWindow *)window;
            NSCefView *cefView = (NSCefView *)editor.webView;
            if ([cefView.data hasChanges]) {
                unsaved++;
            }
            
            // Blockchain check
            if ([cefView checkCloudCryptoNeedBuild]) {
                self.waitingForTerminateApp = YES;
                return NO;
            } else {
                if ([cefView isSaveLocked]) {
                    unsaved++;
                    // [locked_uuids addObject:[NSString stringWithFormat:@"%ld", cefView.uuid]];
                }
            }
        }
    }
    
    if (unsaved > 0) {
        [self saveCurrentSessionDocuments];
        void (^showTerminationDialog)(void) = ^{
        NSAlert *alert = [[NSAlert alloc] init];
        [alert addButtonWithTitle:@"全部保存并退出"];
        [[alert addButtonWithTitle:@"取消"] setKeyEquivalent:@"\e"];
        [alert addButtonWithTitle:@"逐个检查…"];
        [alert addButtonWithTitle:@"放弃更改并退出"];
        [alert setMessageText:[NSString stringWithFormat:@"当前有 %ld 个文档包含未保存的更改", (long)unsaved]];
        [alert setInformativeText:@"选择「全部保存并退出」将保存已打开的本地文档后退出，避免丢失修改。"];
        [alert setAlertStyle:NSAlertStyleInformational];
        
        NSInteger result = [alert runModal];
        if (result == NSAlertFirstButtonReturn) {
            // Save All & Quit
            self.waitingForTerminateApp = YES;
            NSInteger pendingLocalSaves = 0;
            NSMutableArray<ASCTabView *> *untitledDirty = [NSMutableArray array];

            if (controller) {
                [controller.tabsWithChanges removeAllObjects];
                NSArray * tabs = [NSArray arrayWithArray:controller.tabsControl.tabs];
                for (ASCTabView * tab in tabs) {
                    NSCefView * cefView = [controller cefViewWithTab:tab];
                    if (cefView && ([cefView.data hasChanges] || [locked_uuids containsObject:tab.uuid])) {
                        NSString *localPath = [tab.params[@"path"] isKindOfClass:[NSString class]] ? tab.params[@"path"] : nil;
                        if (localPath.length > 0 && [[NSFileManager defaultManager] fileExistsAtPath:localPath]) {
                            tab.params[@"shouldClose"] = @(YES);
                            NSEditorApi::CAscMenuEvent * pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_SAVE);
                            [cefView apply:pEvent];
                            pendingLocalSaves++;
                        } else {
                            [untitledDirty addObject:tab];
                        }
                    } else {
                        [controller.tabsControl removeTab:tab selected:NO animated:NO];
                    }
                }
                if (untitledDirty.count > 0) {
                    controller.tabsWithChanges = untitledDirty;
                    [controller safeCloseTabsWithChanges];
                } else if (pendingLocalSaves == 0 && controller.tabsControl.tabs.count == 0) {
                    [controller.view.window performClose:nil];
                }
            }

            if (self.editorWindowControllers.count > 0 && pendingLocalSaves == 0 && untitledDirty.count == 0) {
                [self safeCloseEditorWindows];
            }
        } else
        if (result == NSAlertSecondButtonReturn) {
            // Cancel
            
        } else
        if (result == NSAlertThirdButtonReturn) {
            // Review Changes...
            self.waitingForTerminateApp = YES;
            
            NSInteger tabs_count = 0;
            if (controller) {
                [controller.tabsWithChanges removeAllObjects];
                NSArray * tabs = [NSArray arrayWithArray:controller.tabsControl.tabs];
                tabs_count = tabs.count;
                if (tabs_count > 0) {
                    NSMutableArray<ASCTabView *> *tabsWithChanges = [NSMutableArray array];
                    for (ASCTabView * tab in tabs) {
                        NSCefView * cefView = [controller cefViewWithTab:tab];
                        if ([cefView.data hasChanges] || [locked_uuids containsObject:tab.uuid]) {
                            [tabsWithChanges addObject:tab];
                        } else {
                            [controller.tabsControl removeTab:tab selected:NO animated:NO];
                        }
                    }
                    
                    controller.tabsWithChanges = [NSMutableArray arrayWithArray:tabsWithChanges];
                    [controller safeCloseTabsWithChanges];
                    
                } else {
                    [controller.view.window performClose:nil];
                }
            }
            
            if (tabs_count == 0) {
                [self safeCloseEditorWindows];
            }
            
        } else {
            // Delete and Quit
            self.waitingForTerminateApp = YES;
            
            if (controller) {
                NSArray * tabs = [NSArray arrayWithArray:controller.tabsControl.tabs];
                for (ASCTabView * tab in tabs) {
                    [controller.tabsControl removeTab:tab selected:NO animated:NO];
                }
                 
                [controller.tabView selectTabViewItemWithIdentifier:rootTabId];
            }
            
            NSMutableArray *controllers = [NSMutableArray arrayWithArray:self.editorWindowControllers];
            for (NSWindowController *controller in controllers) {
                [controller.window close];
            }
        }
        };
        
        if ([ASCEventsController hasFullscreenState]) {
            [[NSNotificationCenter defaultCenter] postNotificationName:CEFEventNameFullscreen
                                                                object:nil
                                                              userInfo:@{@"fullscreen" : @(NO),
                                                                         @"terminate"  : @(YES)
                                                                       }];
            self.terminationDialogPending = YES;
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.3 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
                self.terminationDialogPending = NO;
                showTerminationDialog();
            });
            
        } else {
            showTerminationDialog();
        }
        
        return NO;
    }
    return YES;
}

- (void)presentMainWindow {
    if (self.mainWindowController) {
        [self.mainWindowController.window makeKeyAndOrderFront:nil];
    } else {
        NSStoryboard *storyboard = [NSStoryboard storyboardWithName:StoryboardNameMain bundle:nil];
        ASCTitleWindowController *windowController = [storyboard instantiateControllerWithIdentifier:@"ASCTitleWindowControllerId"];
        self.mainWindowController = windowController;
        ASCTitleWindow *mainWindow = (ASCTitleWindow *)windowController.window;
        [mainWindow makeKeyAndOrderFront:nil];
    }
}

- (void)safeCloseEditorWindows {
    dispatch_async(dispatch_get_main_queue(), ^{
        NSWindowController *controller = [self.editorWindowControllers firstObject];
        if (controller) {
            [controller.window performClose:nil];
        }
    });
}

- (BOOL)validateMenuItem:(NSMenuItem *)item {
#ifdef _MAS
    [self.updateMenuItem setHidden:YES];
    [self.eulaMenuItem setHidden:YES];
#endif
    NSWindow *keyWindow = [NSApp keyWindow];
    ASCTabView * tab = [[ASCSharedSettings sharedInstance] settingByKey:kSettingsCurrentTab];
    BOOL hasKeyWindow = (keyWindow != nil && ([keyWindow isKindOfClass:[ASCTitleWindow class]] || [keyWindow isKindOfClass:[ASCEditorWindow class]]));
    BOOL keyWindowSupportsDocumentOperations = hasKeyWindow && ([keyWindow isKindOfClass:[ASCEditorWindow class]] || tab != nil);
    NSString * productName = [ASCHelper appName];
    
    if ([item action] == @selector(onMenuAbout:)) {
        [item setTitle:[NSString stringWithFormat:NSLocalizedString(@"About %@", nil), productName]];
        return YES;
    } else if ([item action] == @selector(onMenuHide:)) {
        [item setTitle:[NSString stringWithFormat:NSLocalizedString(@"Hide %@", nil), productName]];
        return YES;
    } else if ([item action] == @selector(onMenuQuit:)) {
        [item setTitle:[NSString stringWithFormat:NSLocalizedString(@"Quit %@", nil), productName]];
        return YES;
    } else if ([item action] == @selector(onMenuNew:)) {
        return hasKeyWindow;
    } else if ([item action] == @selector(onMenuOpen:)) {
        return hasKeyWindow;
    } else if ([item action] == @selector(onMenuSave:)) {
        return keyWindowSupportsDocumentOperations;
    } else if ([item action] == @selector(onMenuSaveAs:)) {
        return keyWindowSupportsDocumentOperations;
    } else if ([item action] == @selector(onMenuPrint:)) {
        return keyWindowSupportsDocumentOperations;
    } else if ([item action] == @selector(onShowHelp:)) {
        [item setTitle:[NSString stringWithFormat:NSLocalizedString(@"%@ Help", nil), productName]];
        return YES;
    } else if ([item action] == @selector(onMenuAcknowledgments:)) {
        return YES;
    } else if ([item action] == @selector(onMenuEULA:)) {
        return YES;
    } else if ([item action] == @selector(onPreferences:)) {
        return YES;
    } else if ([item action] == @selector(onMenuPreviousTab:) || [item action] == @selector(onMenuNextTab:)) {
        return [self _mainCommonController].tabsControl.tabs.count > 1;
    } else if ([item action] == @selector(onMenuReopenClosedTab:)) {
        return [[self _mainCommonController] canReopenClosedTab];
    } else if ([item action] == @selector(onMenuRevealInFinder:)) {
        if ([keyWindow isKindOfClass:[ASCEditorWindow class]]) return YES;
        return [[self _mainCommonController] activeDocumentFilePath].length > 0;
    } else if ([item action] == @selector(onMenuShowShortcuts:)) {
        return YES;
    } else if ([item action] == @selector(onMenuToggleRestoreSession:)) {
        BOOL on = [[NSUserDefaults standardUserDefaults] boolForKey:@"DC_RestoreLastSession"];
        [item setState:on ? NSControlStateValueOn : NSControlStateValueOff];
        return YES;
    }
    
    return [super validateMenuItem:item];
}

#pragma mark -
#pragma mark Menu

- (IBAction)onShowHelp:(NSMenuItem *)sender {
    NSString * langCode = [[[NSLocale currentLocale] objectForKey:NSLocaleLanguageCode] lowercaseString];
    NSString * helpUrl  = [NSString stringWithFormat:[ASCConstants appInfo:kHelpUrl], @""];

    id <ASCExternalDelegate> externalDelegate = [[ASCExternalController shared] delegate];

    if (externalDelegate && [externalDelegate respondsToSelector:@selector(onAppPreferredLanguage)]) {
        langCode = [externalDelegate onAppPreferredLanguage];
    }

    if ([@"ru" isEqualToString:langCode]) {
        helpUrl = [NSString stringWithFormat:[ASCConstants appInfo:kHelpUrl], @"ru/"];
    } else if ([@"de" isEqualToString:langCode]) {
        helpUrl = [NSString stringWithFormat:[ASCConstants appInfo:kHelpUrl], @"de/"];
    } else if ([@"fr" isEqualToString:langCode]) {
        helpUrl = [NSString stringWithFormat:[ASCConstants appInfo:kHelpUrl], @"fr/"];
    } else if ([@"es" isEqualToString:langCode]) {
        helpUrl = [NSString stringWithFormat:[ASCConstants appInfo:kHelpUrl], @"es/"];
    }
    
    [[NSWorkspace sharedWorkspace] openURL:[NSURL URLWithString:helpUrl]];
}

- (IBAction)onMenuNew:(NSMenuItem *)sender {
    if (100 == sender.tag) {
        return;
    }
    
    [[NSNotificationCenter defaultCenter] postNotificationName:CEFEventNameCreateTab
                                                        object:nil
                                                      userInfo:@{
                                                                 @"action"  : @(ASCTabActionCreateLocalFile),
                                                                 @"type"    : @(sender.tag),
                                                                 @"active"  : @(YES)
                                                                 }];
}

- (IBAction)onMenuOpen:(NSMenuItem *)sender {
    NSString * directiry = [[ASCSharedSettings sharedInstance] settingByKey:kSettingsLastOpenDirectory];
    
    if (!directiry || directiry.length < 1) {
        directiry = [NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES) firstObject];
    }

    [[NSNotificationCenter defaultCenter] postNotificationName:CEFEventNameOpenLocalFile
                                                        object:nil
                                                      userInfo:@{
                                                                 @"directory": directiry
                                                                 }];
}

- (IBAction)onMenuSave:(NSMenuItem *)sender {
    NSCefView * cefView = [self cefViewFromKeyWindow];
    if (cefView) {
        NSEditorApi::CAscMenuEvent* pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_SAVE);
        [cefView apply:pEvent];
    }
}

- (IBAction)onMenuSaveAs:(NSMenuItem *)sender {
    NSCefView * cefView = [self cefViewFromKeyWindow];
    if (cefView) {
        NSEditorApi::CAscExecCommandJS * pData = new NSEditorApi::CAscExecCommandJS;
        pData->put_Command(L"file:saveas");
        pData->put_FrameName(L"frameEditor");

        NSEditorApi::CAscMenuEvent * pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_EXECUTE_COMMAND_JS);
        pEvent->m_pData = pData;
        
        [cefView apply:pEvent];
    }

}

- (IBAction)onMenuPrint:(NSMenuItem *)sender {
    NSCefView * cefView = [self cefViewFromKeyWindow];
    if (cefView) {
        NSEditorApi::CAscExecCommandJS * pCommand = new NSEditorApi::CAscExecCommandJS;
        pCommand->put_FrameName(L"frameEditor");
        pCommand->put_Command(L"file:print");

        NSEditorApi::CAscMenuEvent * pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_EXECUTE_COMMAND_JS);
        pEvent->m_pData = pCommand;

        [cefView apply:pEvent];
    }
}

- (IBAction)onMenuAcknowledgments:(NSMenuItem *)sender {
    [self presentMainWindow];
    NSWindow * mainWindow = [self getMainWindow];
    ASCCommonViewController * controller = (ASCCommonViewController *)mainWindow.contentViewController;
    [controller openAcknowledgments];
}

- (IBAction)onMenuEULA:(NSMenuItem *)sender {
    [self presentMainWindow];
    NSWindow * mainWindow = [self getMainWindow];
    ASCCommonViewController * controller = (ASCCommonViewController *)mainWindow.contentViewController;
    [controller openEULA];
}

- (IBAction)onMenuAbout:(NSMenuItem *)sender {
//    [NSApp orderFrontStandardAboutPanel:sender];
    [self presentMainWindow];
    NSWindow * mainWindow = [self getMainWindow];
    
    if (mainWindow) {
        ASCCommonViewController * controller = (ASCCommonViewController *)mainWindow.contentViewController;
        
        NSWindowController * windowController = [controller.storyboard instantiateControllerWithIdentifier:@"ASCAboutWindowControllerId"];
        NSWindow * aboutWindow = windowController.window;
        
        NSDictionary * infoDictionary = [[NSBundle mainBundle] infoDictionary];
        // TODO: replace with the real version of the add-on
        NSString *appVersion = [NSString stringWithFormat:@"%@.%@",
                   [infoDictionary objectForKey:@"CFBundleShortVersionString"],
                   [infoDictionary objectForKey:@"ASCBundleBuildNumber"]];
        
        ASCAboutController *aboutController = (ASCAboutController *)aboutWindow.contentViewController;
#ifdef USE_ADDON_MODE
        NSString *addonVersion = nil;
        BOOL isInstalled = [[ASCAddonManager sharedManager] isInstalled:&addonVersion];
        aboutController.aiToolsHidden = !isInstalled;
        if (isInstalled) {
            aboutController.aiToolsVersion = (addonVersion && addonVersion.length > 0) ? addonVersion : appVersion;
        } else {
            aboutController.aiToolsVersion = @"";
        }
#else
        aboutController.aiToolsHidden = YES;
#endif
        
        NSRect parentFrame = mainWindow.frame;
        NSRect childFrame = aboutWindow.frame;
        [aboutWindow setFrameOrigin:NSMakePoint(NSMidX(parentFrame) - childFrame.size.width / 2,
                                                NSMidY(parentFrame) - childFrame.size.height / 2)];
        // Show the window first to apply the coordinates
        [aboutWindow makeKeyAndOrderFront:nil];
        [NSApp runModalForWindow:aboutWindow];
    }
}

- (IBAction)onPreferences:(NSMenuItem *)sender {
    [self presentMainWindow];
    NSWindow * mainWindow = [self getMainWindow];
    ASCCommonViewController * controller = (ASCCommonViewController *)mainWindow.contentViewController;
    [controller openPreferences];
}

- (IBAction)onMenuHide:(NSMenuItem *)sender {
    [NSApp hide:sender];
}

- (IBAction)onMenuQuit:(NSMenuItem *)sender {
    [NSApp terminate:sender];
}

- (NSWindow *)getMainWindow {
    return self.mainWindowController ? self.mainWindowController.window : nil;
}

- (NSWindow *)effectiveKeyWindow {
    NSWindow *keyWindow = [NSApp keyWindow];
    if (keyWindow && ([keyWindow isKindOfClass:[ASCTitleWindow class]] || [keyWindow isKindOfClass:[ASCEditorWindow class]])) {
        return keyWindow;
    }
    for (NSWindow *window in [NSApp orderedWindows]) {
        if ([window isKindOfClass:[ASCTitleWindow class]] || [window isKindOfClass:[ASCEditorWindow class]]) {
            return window;
        }
    }
    return nil;
}

- (NSCefView *)cefViewFromKeyWindow {
    NSWindow *keyWindow = [NSApp keyWindow];
    if (!keyWindow) {
        return nil;
    }
    
    if ([keyWindow isKindOfClass:[ASCTitleWindow class]]) {
        ASCTabView *tab = [[ASCSharedSettings sharedInstance] settingByKey:kSettingsCurrentTab];
        if (tab) {
            ASCCommonViewController *controller = (ASCCommonViewController *)keyWindow.contentViewController;
            return [controller cefViewWithTab:tab];
        }
    } else
    if ([keyWindow isKindOfClass:[ASCEditorWindow class]]) {
        ASCEditorWindow *editor = (ASCEditorWindow *)keyWindow;
        return (NSCefView *)editor.webView;
    }
    return nil;
}

- (void)saveLocalFileWithParams:(NSDictionary *)params {
    if (params) {
        NSString * path         = params[@"path"];
        NSString * viewId       = params[@"viewId"];
        NSArray * formats       = params[@"supportedFormats"];
        
        //        __block NSInteger fileType = [params[@"fileType"] intValue];
        
        __block ASCSavePanelWithFormatController * saveController = [ASCSavePanelWithFormatController new];
        
        NSSavePanel * savePanel = [saveController savePanel];
        
        saveController.filters = formats;
        saveController.original = params[@"original"];
        //        saveController.filterType = fileType;
        
        if (!path || path.length < 1) {
            path = [NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES) firstObject];
        }
        
        BOOL isDir;
        if (![[NSFileManager defaultManager] fileExistsAtPath:path isDirectory:&isDir]) {
            NSString * savedPath = [[NSUserDefaults standardUserDefaults] objectForKey:ASCUserLastSavePath];
            
            if (savedPath && savedPath.length > 0) {
                path = [savedPath stringByAppendingPathComponent:path];
            } else {
                path = [[NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES) firstObject] stringByAppendingPathComponent:path];
            }
        }
        
        savePanel.directoryURL = [NSURL fileURLWithPath:[path stringByDeletingLastPathComponent]];
        savePanel.canCreateDirectories = YES;
        savePanel.nameFieldStringValue = [[path lastPathComponent] stringByDeletingPathExtension];
        
        [savePanel beginSheetModalForWindow:[NSApp mainWindow] completionHandler:^(NSInteger result){
            [savePanel orderOut:self];
            
            NSEditorApi::CAscLocalSaveFileDialog * saveData = new NSEditorApi::CAscLocalSaveFileDialog();
            CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
            
            if (result == NSFileHandlingPanelOKButton) {
                [[NSUserDefaults standardUserDefaults] setObject:[[savePanel directoryURL] path] forKey:ASCUserLastSavePath];
                [[NSUserDefaults standardUserDefaults] synchronize];
                
                NSString * path = [NSString stringWithFormat:@"%@", [[savePanel URL] path]];
                
                saveData->put_Path([path stdwstring]);
                saveData->put_Id([viewId intValue]);
                saveData->put_FileType((int)[saveController filterType]);
            } else {
                saveData->put_Id([viewId intValue]);
                saveData->put_Path(L"");
            }
            
            NSEditorApi::CAscMenuEvent* pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_LOCALFILE_SAVE_PATH);
            pEvent->m_pData = saveData;
            
            appManager->Apply(pEvent);
        }];
    }
}

- (BOOL)canOpenFile:(NSString *)path tab:(ASCTabView *)tab {
    BOOL canOpen = NO;
    
    if (path) {
        
        NSURL * urlFile = [NSURL URLWithString:[path stringByAddingPercentEncodingWithAllowedCharacters:[NSCharacterSet URLQueryAllowedCharacterSet]]];
        
        if (urlFile && [urlFile host]) {
            canOpen = YES;
        } else {
            int fileFormatType = CCefViewEditor::GetFileFormat([path stdwstring]);
            canOpen = (0 != fileFormatType);
        }
    }
    
    if (!canOpen) {
        NSAlert *alert = [[NSAlert alloc] init];
        [alert addButtonWithTitle:NSLocalizedString(@"OK", nil)];
        [alert setMessageText:NSLocalizedString(@"File can not be open.", nil)];
        [alert setInformativeText:[NSString stringWithFormat:NSLocalizedString(@"File \"%@\" can not be open or not exist.", nil), path]];
        [alert setAlertStyle:NSAlertStyleCritical];
        [alert beginSheetModalForWindow:[NSApp mainWindow]  completionHandler:^(NSModalResponse returnCode) {
            if (tab) {
                //[self.tabsControl removeTab:tab animated:NO];
            }
        }];
    }
    
    return canOpen;
}

#pragma mark -
#pragma mark App Appearance

- (void)updateAppAppearance {
    if (@available(macOS 10.14, *)) {
        NSString * theme = [ASCThemesController currentThemeId];
        if ([theme isEqualToString:uiThemeSystem]) {
            [NSApp setAppearance:nil];
        } else
        if ([ASCThemesController isCurrentThemeDark]) {
            [NSApp setAppearance:[NSAppearance appearanceNamed:NSAppearanceNameDarkAqua]];
        } else {
            [NSApp setAppearance:[NSAppearance appearanceNamed:NSAppearanceNameAqua]];
        }
    }
}

#pragma mark -
#pragma mark Notification handlers

- (void)refreshAllWindowsWoGlass:(NSDictionary *)prefs {
    NSDictionary *effective = [prefs isKindOfClass:[NSDictionary class]]
        ? prefs
        : [[NSUserDefaults standardUserDefaults] dictionaryForKey:kSettingsDocCenterPrefs];
    for (NSWindow *win in [NSApp windows]) {
        if ([win isKindOfClass:[ASCTitleWindow class]]) {
            [(ASCTitleWindow *)win applyWoGlassPrefs:effective];
            ASCCommonViewController *vc = (ASCCommonViewController *)win.contentViewController;
            if ([vc isKindOfClass:[ASCCommonViewController class]]) {
                for (ASCTabView *tab in vc.tabsControl.tabs) {
                    [tab setNeedsDisplay:YES];
                }
            }
        } else if ([win isKindOfClass:[ASCEditorWindow class]]) {
            [(ASCEditorWindow *)win applyWoGlassPrefs:effective];
        }
    }
}

- (void)onWoAppearanceChanged:(NSNotification *)notification {
    dispatch_async(dispatch_get_main_queue(), ^{
        [self refreshAllWindowsWoGlass:notification.userInfo];
    });
}

- (void)onSystemThemeChanged:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        [self updateAppAppearance];
        [self refreshAllWindowsWoGlass:nil];
        
        NSDictionary * info = (NSDictionary *)notification.userInfo;
        NSString * mode = info[@"mode"];
        CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
        
        NSMutableDictionary * json = [[NSMutableDictionary alloc] initWithDictionary: @{@"theme": @{@"system": mode}}];
        std::wstring params = [[json jsonString] stdwstring];
        
        NSEditorApi::CAscExecCommandJS * pCommand = new NSEditorApi::CAscExecCommandJS;
        pCommand->put_Command(L"renderervars:changed");
        pCommand->put_Param(params);
        
        NSEditorApi::CAscMenuEvent* pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_EXECUTE_COMMAND_JS);
        pEvent->m_pData = pCommand;
        appManager->SetEventToAllMainWindows(pEvent);
        
        Boolean updateThemeInEditor = [[ASCThemesController currentThemeId] isEqualToString:uiThemeSystem];
        for (int uuid : appManager->GetViewsId()) {
            CCefView * cef = appManager->GetViewById((int)uuid);
            if (cef && cef->GetType() == cvwtEditor) {
                pCommand = new NSEditorApi::CAscExecCommandJS;
                pCommand->put_FrameName(L"frameEditor");
                pCommand->put_Command(L"renderervars:changed");
                pCommand->put_Param(params);
                
                pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_EXECUTE_COMMAND_JS);
                pEvent->m_pData = pCommand;
                cef->Apply(pEvent);

                if ( updateThemeInEditor) {
                    pCommand = new NSEditorApi::CAscExecCommandJS;
                    pCommand->put_FrameName(L"frameEditor");
                    pCommand->put_Command(L"uitheme:changed");
                    pCommand->put_Param(L"theme-system");

                    pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_EXECUTE_COMMAND_JS);
                    pEvent->m_pData = pCommand;
                    cef->Apply(pEvent);
                }
            }
        }
        
        [[ASCEditorJSVariables instance] setVariable:@"theme" withObject:@{@"id": [ASCThemesController currentThemeId],
                                                                         @"type": [ASCThemesController isCurrentThemeDark] ? @"dark" : @"light",
                                                                       @"system": mode}];
        [[ASCEditorJSVariables instance] apply];
        
        json = [[NSMutableDictionary alloc] initWithDictionary: @{@"theme": [ASCThemesController actualThemeId]}];
        appManager->UpdatePlugins([[json jsonString] stdwstring]);
    }
}

- (void)onUIThemeChanged:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        [self updateAppAppearance];
        [self refreshAllWindowsWoGlass:nil];
        
        NSDictionary * params = (NSDictionary *)notification.userInfo;
        std::wstring wtheme = [params[@"uitheme"] stdwstring];
        NSString * theme = params[@"uitheme"];
        CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
        
        NSEditorApi::CAscExecCommandJS * pCommand = new NSEditorApi::CAscExecCommandJS;
        pCommand->put_Command(L"uitheme:changed");
        pCommand->put_Param(wtheme);
        
        NSEditorApi::CAscMenuEvent* pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_EXECUTE_COMMAND_JS);
        pEvent->m_pData = pCommand;
        appManager->SetEventToAllMainWindows(pEvent);
        
        NSMutableDictionary * json = [[NSMutableDictionary alloc] initWithDictionary: @{@"theme": theme}];
        appManager->UpdatePlugins([[json jsonString] stdwstring]);
       
        for (int uuid : appManager->GetViewsId()) {
            CCefView * cef = appManager->GetViewById((int)uuid);
            if (cef && cef->GetType() == cvwtEditor) {
                pCommand = new NSEditorApi::CAscExecCommandJS;
                pCommand->put_FrameName(L"frameEditor");
                pCommand->put_Command(L"uitheme:changed");
                pCommand->put_Param(wtheme);

                pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_EXECUTE_COMMAND_JS);
                pEvent->m_pData = pCommand;
                cef->Apply(pEvent);
            }
        }
        
        [[ASCEditorJSVariables instance] setParameter:@"uitheme" withString:theme];
        [[ASCEditorJSVariables instance] applyParameters];
    }
}

#pragma mark -
#pragma mark CEF events handlers

- (void)onCEFCreateTab:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        NSMutableDictionary * params = [notification.userInfo mutableCopy];
        
        if ([params[@"action"] isEqualToNumber:@(ASCTabActionCreateLocalFileFromTemplate)]) {
            if ( [params objectForKey:@"path"] or [params objectForKey:@"id"] ) {}
            else {
                NSOpenPanel * openPanel = [NSOpenPanel openPanel];
                NSMutableArray * filter = [NSMutableArray array];
                
                if ( [params[@"type"] isEqualToNumber:@((int)AscEditorType::etPresentation)] ) {
                    [filter addObjectsFromArray:@[@"potx", @"otp"]];
                } else if ( [params[@"type"] isEqualToNumber:@((int)AscEditorType::etSpreadsheet)] ) {
                    [filter addObjectsFromArray:@[@"xltx", @"xltm", @"ots"]];
                } else {
                    [filter addObjectsFromArray:@[@"dotx", @"ott"]];
                }
                
                openPanel.canChooseDirectories = NO;
                openPanel.allowsMultipleSelection = NO;
                openPanel.canChooseFiles = YES;
                openPanel.allowedFileTypes = filter;
                
                if ([openPanel runModal] == NSModalResponseOK) {
                    [params setValue:[[openPanel URL] path] forKey:@"path"];
                } else return;
            }
        } else
        if ([params[@"action"] isEqualToNumber:@(ASCTabActionOpenLocalRecentFile)] ||
            [params[@"action"] isEqualToNumber:@(ASCTabActionOpenLocalFile)])
        {
            if ( ![self canOpenFile:params[@"path"] tab:nil] ) {
                return;
            }
        }
        
        for (NSWindow *window in [NSApp windows]) {
            if ([window isKindOfClass:[ASCTitleWindow class]]) {
                ASCCommonViewController *common = (ASCCommonViewController *)window.contentViewController;
                ASCTabView * existTab = [common tabWithParam:@"url" value:params[@"url"]];
                if (!existTab) {
                    existTab = [common tabWithParam:@"path" value:params[@"path"]];
                }
                if (existTab) {
                    [common.tabsControl selectTab:existTab];
                    return;
                }
                
            } else
            if ([window isKindOfClass:[ASCEditorWindow class]]) {
                ASCEditorWindow *editor = (ASCEditorWindow *)window;
                NSCefView *cefView = (NSCefView *)editor.webView;
                if (cefView) {
                    if ([cefView.data.url isEqualToString:params[@"url"]] || [cefView.data.path isEqualToString:params[@"path"]]) {
                        [editor makeKeyAndOrderFront:nil];
                        return;
                    }
                }
            }
        }
        
        ASCTabActionType action = (ASCTabActionType)[params[@"action"] intValue];
        NSString *title = [NSString stringWithFormat:@"%@...", NSLocalizedString(@"Opening", nil)];
        
        if ([self preferOpenEditorWindow] && action != ASCTabActionOpenPortal) {
            CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
            NSCefView * cefView = [[NSCefView alloc] initWithFrame:CGRectZero];
            
            NSCefData *cefData = [[NSCefData alloc] initWith:title viewType:cvwtEditor];
            
            cefData.url = params[@"url"];
            cefData.path = params[@"path"];
            cefData.cloudName = params[@"cloud"];
            cefView.data = cefData;
            
            [cefView create:appManager withType:cvwtEditor];
            [cefView setBackgroundColor:[ASCThemesController currentThemeColor:windowBackgroundColor]];
            
            NSDictionary *widgetInfo = @{@"widgetType": @"window", @"captionHeight": TOOLBTN_HEIGHT};
            [cefView setParentWidgetInfoWithJson:[widgetInfo jsonString]];
            
            ASCTabViewType type = ASCTabViewTypeOpening;
            switch (action) {
                case ASCTabActionOpenUrl: {
                    [cefView loadWithUrl:params[@"url"]];
                    
                    if (params[@"title"] && [params[@"title"] length] > 0) {
                        title = params[@"title"];
                    }
                    
                    break;
                }
                
                case ASCTabActionCreateLocalFileFromTemplate:
                case ASCTabActionCreateLocalFile: {
                    AscEditorType docType = AscEditorType::etDocument;
                    if ( [params[@"type"] isKindOfClass:[NSString class]] ) {
                        NSString * param = params[@"type"];
                        if ([param isEqualToString:@"cell"]) docType = AscEditorType::etSpreadsheet;
                        else if ([param isEqualToString:@"slide"]) docType = AscEditorType::etPresentation;
                        else if ([param isEqualToString:@"form"]) docType = AscEditorType::etDocumentMasterForm;
//                        else /*if ([param isEqualToString:@"word"])*/ docType = AscEditorType::etDocument;
                    } else docType = (AscEditorType)[params[@"type"] intValue];
                    
                    NSString * docName = NSLocalizedString(@"Untitled", nil);
                    
                    switch (docType) {
                        case AscEditorType::etDocument:
                            docName = [NSString stringWithFormat:NSLocalizedString(@"Document %ld.docx", nil), ++self.documentNameCounter];
                            break;
                        case AscEditorType::etSpreadsheet:
                            docName = [NSString stringWithFormat:NSLocalizedString(@"Spreadsheet %ld.xlsx", nil), ++self.spreadsheetNameCounter];
                            break;
                        case AscEditorType::etPresentation:
                            docName = [NSString stringWithFormat:NSLocalizedString(@"Presentation %ld.pptx", nil), ++self.presentationNameCounter];
                            break;
                        case AscEditorType::etDocumentMasterOForm:
                        case AscEditorType::etDocumentMasterForm:
                            docName = [NSString stringWithFormat:NSLocalizedString(@"Document %ld.pdf", nil), ++self.pdfNameCounter];
                            break;
                        default: break;
                    }
                    
                    if (action == ASCTabActionCreateLocalFile ) {
                        [cefView createFileWithName:docName type:docType];
                    } else {
                        [cefView createFileWithNameFromTemplate:docName tplpath:params[@"path"]];
                    }
                    
                    break;
                }
                
                case ASCTabActionOpenLocalFile: {
                    NSString * filePath = params[@"path"];
                    
                    int fileFormatType = CCefViewEditor::GetFileFormat([filePath stdwstring]);
                    [cefView openFileWithName:filePath type:fileFormatType];
                    
                    [[AnalyticsHelper sharedInstance] recordCachedEventWithCategory:ASCAnalyticsCategoryApplication
                                                                             action:@"Open local file"
                                                                              label:nil
                                                                              value:nil];
                    
                    break;
                }
                case ASCTabActionOpenLocalRecoverFile: {
                    NSInteger docId = [params[@"fileId"] intValue];
                    [cefView openRecoverFileWithId:docId];
                    
                    [[AnalyticsHelper sharedInstance] recordCachedEventWithCategory:ASCAnalyticsCategoryApplication
                                                                             action:@"Open local recover file"
                                                                              label:nil
                                                                              value:nil];
                    
                    break;
                }
                case ASCTabActionOpenLocalRecentFile: {
                    NSInteger docId = [params[@"fileId"] intValue];
                    
                    if ( !(docId < 0) )
                        [cefView openRecentFileWithId:docId];
                    else {
                        NSString * filePath = params[@"path"];
                        if ( filePath && filePath.length )
                            [cefView loadWithUrl:filePath];
                    }
                    
                    [[AnalyticsHelper sharedInstance] recordCachedEventWithCategory:ASCAnalyticsCategoryApplication
                                                                             action:@"Open local file"
                                                                              label:nil
                                                                              value:nil];
                    
                    break;
                }
                
                default:
                    break;
            }
            
            ASCEditorWindowController *windowController = nil;
            if (self.mainWindowController && self.mainWindowController.window) {
                ASCTitleWindowController *mainWindowController = (ASCTitleWindowController *)self.mainWindowController;
                NSRect mainFrame = [mainWindowController normalFrame];
                mainFrame.origin.x += 30;
                mainFrame.origin.y -= 30;
                windowController = [ASCEditorWindowController initWithFrame:mainFrame];
                if ( [mainWindowController.window isZoomed] ) {
                    [windowController.window setIsZoomed:YES];
                }
            } else {
                windowController = [ASCEditorWindowController initWithDefaultFrame];
            }
            [self.editorWindowControllers addObject:windowController];
            
            ASCEditorWindow *editorWindow = (ASCEditorWindow *)windowController.window;
            [editorWindow setTitleVisibility:NSWindowTitleHidden];
            [editorWindow setTitle:title];
            
            NSViewController *contentViewController = windowController.contentViewController;
            if (contentViewController && contentViewController.view) {
                editorWindow.webView = cefView;
                [contentViewController.view addSubview:cefView];
                [cefView autoPinEdgesToSuperviewEdges];
                NSLog(@"Tab detached: WebView moved to new window");
            }
            
            [editorWindow makeKeyAndOrderFront:nil];
            
            NSDictionary *windowFeatures = @{@"skiptoparea": TOOLBTN_HEIGHT, @"singlewindow": @YES};
            [cefView sendCommand:@"window:features" withParam:[windowFeatures jsonString]];
            [cefView sendCommand:@"editor:config" withParam:@"request"];
            
        } else {
            [self presentMainWindow];
            ASCTitleWindowController *controller = (ASCTitleWindowController *)self.mainWindowController;
            ASCCommonViewController *common = (ASCCommonViewController *)controller.contentViewController;
            
            ASCTabView *tab = [[ASCTabView alloc] initWithFrame:CGRectZero];
            tab.title       = [NSString stringWithFormat:@"%@...", NSLocalizedString(@"Opening", nil)];
            tab.type        = ASCTabViewTypeOpening;
            tab.params      = [params mutableCopy];
            
            if ([params[@"action"] isEqualToNumber:@(ASCTabActionCreateLocalFile)]) {
                // Prevent add tab if necessary
            }
            
            if (params[@"external"]) {
                dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 0.9 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{
                    [common.tabsControl addTab:tab selected:[params[@"active"] boolValue]];
                });
            } else {
                [common.tabsControl addTab:tab selected:[params[@"active"] boolValue]];
            }
        }
    }
}

- (void)onCEFStartSave:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        NSString * fileName = notification.userInfo[@"fileName"];
        NSNumber * idx      = notification.userInfo[@"idx"];
        
        NSSavePanel * savePanel = [NSSavePanel savePanel];
        //        [savePanel setDirectoryURL:[NSURL URLWithString:[NSSearchPathForDirectoriesInDomains(NSDownloadsDirectory, NSUserDomainMask, YES) firstObject]]];
        if (fileName && fileName.length > 0) {
            [savePanel setAllowedFileTypes:@[fileName.pathExtension]];
            [savePanel setNameFieldStringValue:[fileName lastPathComponent]];
        }
        
        CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
        
        [savePanel beginSheetModalForWindow:[NSApp mainWindow] completionHandler:^(NSInteger result){
            [savePanel orderOut:self];
            
            if (result == NSFileHandlingPanelOKButton) {
                appManager->EndSaveDialog([[[savePanel URL] path] stdwstring], [idx unsignedIntValue]);
            } else {
                appManager->EndSaveDialog(L"", [idx unsignedIntValue]);
            }
        }];
    }
}

- (void)onCEFSaveLocalFile:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        NSDictionary * params = (NSDictionary *)notification.userInfo;
        NSString * viewId = params[@"viewId"];
        
        for (NSWindow *window in [NSApp windows]) {
            if ([window isKindOfClass:[ASCTitleWindow class]]) {
                ASCCommonViewController * controller = (ASCCommonViewController *)window.contentViewController;
                ASCTabView * tab = [controller.tabsControl tabWithUUID:viewId];
                if (tab) {
                    [tab.params addEntriesFromDictionary:params];
                    [controller.tabsControl selectTab:tab];
                    [self saveLocalFileWithParams:tab.params];
                    
                    [[AnalyticsHelper sharedInstance] recordCachedEventWithCategory:ASCAnalyticsCategoryApplication
                                                                             action:@"Save local file"
                                                                              label:nil
                                                                              value:nil];
                    break;
                }
                
            } else
            if ([window isKindOfClass:[ASCEditorWindow class]]) {
                ASCEditorWindow *editor = (ASCEditorWindow *)window;
                ASCEditorWindowController *controller = (ASCEditorWindowController *)editor.windowController;
                if (controller && [controller holdView:viewId]) {
                    [controller.params addEntriesFromDictionary:params];
                    [self saveLocalFileWithParams:params];
                    
                    [[AnalyticsHelper sharedInstance] recordCachedEventWithCategory:ASCAnalyticsCategoryApplication
                                                                             action:@"Save local file"
                                                                              label:nil
                                                                              value:nil];
                    break;
                }
            }
        }
    }
}

- (void)onCEFOnOpenLocalFile:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        NSString * directory = notification.userInfo[@"directory"];
        
        if (!directory || directory.length < 1) {
            directory = [NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES) firstObject];
        }
        
        NSOpenPanel * openPanel = [NSOpenPanel openPanel];
        NSMutableArray * filter = [NSMutableArray array];
        [filter addObjectsFromArray:[ASCConstants documents]];
        [filter addObjectsFromArray:[ASCConstants spreadsheets]];
        [filter addObjectsFromArray:[ASCConstants presentations]];
        [filter addObjectsFromArray:[ASCConstants draws]];
        
        openPanel.canChooseDirectories = NO;
        openPanel.allowsMultipleSelection = NO;
        openPanel.canChooseFiles = YES;
        openPanel.allowedFileTypes = filter;
        openPanel.directoryURL = [NSURL fileURLWithPath:directory];
        
        [openPanel beginSheetModalForWindow:[NSApp mainWindow] completionHandler:^(NSInteger result){
            [openPanel orderOut:self];
            
            if (result == NSFileHandlingPanelOKButton) {
                [[NSNotificationCenter defaultCenter] postNotificationName:CEFEventNameCreateTab
                                                                    object:nil
                                                                  userInfo:@{
                    @"action"  : @(ASCTabActionOpenLocalFile),
                    @"path"    : [[openPanel URL] path],
                    @"active"  : @(YES)
                }];
            }
        }];
    }
}

- (void)onCEFEditorEvent:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        id json = notification.userInfo;
        
        NSString * viewId = json[@"viewId"];
        NSDictionary * data = json[@"data"];
        
        if (viewId && data) {
            NSString * action = data[@"action"];
            
            if ( action ) {
                if ( [action isEqualToString:@"file:close"] ) {
                    for (NSWindow *window in [NSApp windows]) {
                        if ([window isKindOfClass:[ASCTitleWindow class]]) {
                            ASCCommonViewController * controller = (ASCCommonViewController *)window.contentViewController;
                            ASCTabView * tab = [controller.tabsControl tabWithUUID:viewId];
                            if (tab) {
                                [controller.tabsControl removeTab:tab selected:NO animated:NO];
                                break;
                            }
                            
                        } else
                        if ([window isKindOfClass:[ASCEditorWindow class]]) {
                            ASCEditorWindow *editor = (ASCEditorWindow *)window;
                            ASCEditorWindowController *controller = (ASCEditorWindowController *)editor.windowController;
                            if (controller && [controller holdView:viewId]) {
                                [editor close];
                                break;
                            }
                        }
                    }
                    
                } else
                if ( [action isEqualToString:@"file:open"] ){
                    NSNotification * notification = [NSNotification notificationWithName: CEFEventNameOpenLocalFile
                                                                                  object: nil
                                                                                userInfo: @{@"directory":@""}];
                    [self onCEFOnOpenLocalFile: notification];
                }
            }
        }
    }
}

- (void)onCEFWebAppsFeatures:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        id json = notification.userInfo;

        NSString * viewId = json[@"viewId"];
        NSString * info = json[@"info"];
        
        if (viewId) {
            NSCefView * cefView = nil;
            for (NSWindow *window in [NSApp windows]) {
                if ([window isKindOfClass:[ASCTitleWindow class]]) {
                    ASCCommonViewController * controller = (ASCCommonViewController *)window.contentViewController;
                    ASCTabView * tab = [controller.tabsControl tabWithUUID:viewId];
                    if (tab) {
                        cefView = [controller cefViewWithTab:tab];
                        break;
                    }
                    
                } else
                if ([window isKindOfClass:[ASCEditorWindow class]]) {
                    ASCEditorWindow *editor = (ASCEditorWindow *)window;
                    ASCEditorWindowController *controller = (ASCEditorWindowController *)editor.windowController;
                    if (controller && [controller holdView:viewId]) {
                        cefView = (NSCefView *)editor.webView;
                        break;
                    }
                }
            }
            
            if (cefView) {
                NSCefData * data = [cefView data];
                [data setFeatures:info];
            }
        }
    }
}

- (void)onCEFOpenLocalImage:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        NSString * directory = notification.userInfo[@"path"];
        NSInteger fileId = [notification.userInfo[@"fileId"] intValue];
        
        if (!directory || directory.length < 1) {
            directory = [NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES) firstObject];
        }
        
        NSOpenPanel * openPanel = [NSOpenPanel openPanel];
        
        openPanel.canChooseDirectories = NO;
        openPanel.allowsMultipleSelection = NO;
        openPanel.canChooseFiles = YES;
        openPanel.allowedFileTypes = [ASCConstants images];
        openPanel.directoryURL = [NSURL fileURLWithPath:directory];
        
        [openPanel beginSheetModalForWindow:[NSApp mainWindow] completionHandler:^(NSInteger result){
            [openPanel orderOut:self];
            
            CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
            
            NSEditorApi::CAscLocalOpenFileDialog * imageInfo = new NSEditorApi::CAscLocalOpenFileDialog();
            imageInfo->put_Id((int)fileId);
            
            if (result == NSFileHandlingPanelOKButton) {
                imageInfo->put_Path([[[openPanel URL] path] stdwstring]);
            } else {
                imageInfo->put_Path(L"");
            }
            
            NSEditorApi::CAscMenuEvent* pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_LOCALFILE_ADDIMAGE);
            pEvent->m_pData = imageInfo;
            
            appManager->Apply(pEvent);
        }];
    }
}

- (void)onCEFOpenFileDialog:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        NSString * directory = notification.userInfo[@"path"];
        NSString * fileTypes = notification.userInfo[@"filter"];
        NSInteger fileId = [notification.userInfo[@"fileId"] intValue];
        BOOL isMulti = [notification.userInfo[@"isMulti"] boolValue];
        
        if (!directory || directory.length < 1) {
            directory = [NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES) firstObject];
        }
        
        NSArray * allowedFileTypes = @[];
        
        if ([fileTypes length] == 0) {
            NSMutableArray * filter = [NSMutableArray array];
            [filter addObjectsFromArray:[ASCConstants documents]];
            [filter addObjectsFromArray:[ASCConstants spreadsheets]];
            [filter addObjectsFromArray:[ASCConstants presentations]];
            [filter addObjectsFromArray:[ASCConstants draws]];
            [filter addObjectsFromArray:[ASCConstants csvtxt]];
            
            allowedFileTypes = filter;
        } else if ([fileTypes isEqualToString:CEFOpenFileFilterImage]) {
            allowedFileTypes = [ASCConstants images];
        } else if ([fileTypes isEqualToString:CEFOpenFileFilterAudio]) {
            allowedFileTypes = [ASCConstants audios];
        } else if ([fileTypes isEqualToString:CEFOpenFileFilterVideo]) {
            allowedFileTypes = [ASCConstants videos];
        } else if ([fileTypes isEqualToString:CEFOpenFileFilterPlugin]) {
            allowedFileTypes = [ASCConstants plugins];
        } else if ([fileTypes isEqualToString:CEFOpenFileFilterDocument]) {
            allowedFileTypes = [ASCConstants documents];
        } else if ([fileTypes isEqualToString:CEFOpenFileFilterSpreadsheet]) {
            allowedFileTypes = [ASCConstants spreadsheets];
        } else if ([fileTypes isEqualToString:CEFOpenFileFilterPresentation]) {
            allowedFileTypes = [ASCConstants presentations];
        } else if ([fileTypes isEqualToString:CEFOpenFileFilterCsvTxt]) {
            allowedFileTypes = [ASCConstants csvtxt];
        } else if ([fileTypes isEqualToString:CEFOpenFileFilterCrypto]) {
            allowedFileTypes = [ASCConstants cancryptformats];
        } else if ([fileTypes isEqualToString:CEFOpenFileFilterXML]) {
            allowedFileTypes = [ASCConstants xmldata];
        } else if ([fileTypes isEqualToString:@"any"] || [fileTypes isEqualToString:@"*.*"]) {
            //            allowedFileTypes = @[@"*.*"];
        } else {
            // filters come in view "*.docx *.pptx *.xlsx"
            NSError *error = nil;
            NSRegularExpression * regex = [NSRegularExpression regularExpressionWithPattern:@"[\\(\\)\\*\\.]" options:NSRegularExpressionCaseInsensitive error:&error];
            NSString * filters = [regex stringByReplacingMatchesInString:fileTypes options:0 range:NSMakeRange(0, [fileTypes length]) withTemplate:@""];
            allowedFileTypes = [filters componentsSeparatedByString:@" "];
        }
        
        NSOpenPanel * openPanel = [NSOpenPanel openPanel];
        
        openPanel.canChooseDirectories = NO;
        openPanel.allowsMultipleSelection = NO;
        openPanel.canChooseFiles = YES;
        openPanel.directoryURL = [NSURL fileURLWithPath:directory];
        
        if (allowedFileTypes.count > 0) {
            openPanel.allowedFileTypes = allowedFileTypes;
        }
        
        [openPanel beginSheetModalForWindow:[NSApp mainWindow] completionHandler:^(NSInteger result){
            [openPanel orderOut:self];
            
            CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
            
            NSEditorApi::CAscLocalOpenFileDialog * imageInfo = new NSEditorApi::CAscLocalOpenFileDialog();
            imageInfo->put_Id((int)fileId);
            imageInfo->put_Filter([fileTypes stdwstring]);
            
            if (result == NSFileHandlingPanelOKButton) {
                imageInfo->put_Path([[[openPanel URL] path] stdwstring]);
            } else {
                imageInfo->put_Path(L"");
            }
            
            if (isMulti) {
                imageInfo->put_IsMultiselect(true);
            }
            
            NSEditorApi::CAscMenuEvent* pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_DOCUMENTEDITORS_OPENFILENAME_DIALOG);
            pEvent->m_pData = imageInfo;
            
            appManager->Apply(pEvent);
        }];
    }
}

- (void)onCEFFileInFinder:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        NSString * info = notification.userInfo[@"info"];
        if (NSDictionary * json = [info dictionary]) {
            NSURL * fileUrl = [NSURL fileURLWithPath:json[@"path"]];
            [[NSWorkspace sharedWorkspace] activateFileViewerSelectingURLs:@[fileUrl]];
        }
    }
}

- (void)onCEFCertificatePreview:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        id json = notification.userInfo;
        
        NSString * text = json[@"text"];
        NSString * path = json[@"path"];
        
        if (path && path.length > 0) {
            ASCCertificateQLPreviewController * controller = [ASCCertificateQLPreviewController new];
            [controller previewBy:[NSURL fileURLWithPath:path]];
        } else
        if (text && text.length > 0) {
            NSWindow * window = [self effectiveKeyWindow];
            NSViewController * controller = nil;
            if (window && (controller = window.contentViewController) != nil) {
                ASCCertificatePreviewController * previewController = [[ASCCertificatePreviewController alloc] init:controller];
                [previewController presentTextInfo:text];
            }
        }
    }
}

- (void)onCEFEditorDocumentReady:(NSNotification *)notification {
    //
    if (notification && notification.userInfo) {
        NSArray * printers = [NSPrinter printerNames];
        
        if ([printers count] != 0) {
            NSMutableArray * arr = [NSMutableArray array];
            
            for (NSString * printerName in printers) {
                [arr addObject:@{@"name": printerName}];
            }
            
            id info = notification.userInfo;
            if (NSString * viewId = info[@"viewId"]) {
                CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
                
                int cefViewId = [viewId intValue];
                CCefView * cef = appManager->GetViewById(cefViewId);
                if (cef && cef->GetType() == cvwtEditor) {
                    NSString * def_printer_name = arr[0][@"name"];
                    NSMutableDictionary * json = [[NSMutableDictionary alloc] initWithDictionary:
                                                  @{
                        @"current_printer": def_printer_name,
                        @"printers": arr
                    }];
                    
                    NSEditorApi::CAscExecCommandJS * pCommand = new NSEditorApi::CAscExecCommandJS;
                    pCommand->put_FrameName(L"frameEditor");
                    pCommand->put_Command(L"printer:config");
                    pCommand->put_Param([[json jsonString] stdwstring]);
                    
                    NSEditorApi::CAscMenuEvent * pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_CEF_EXECUTE_COMMAND_JS);
                    pEvent->m_pData = pCommand;
                    
                    cef->Apply(pEvent);
                }
            }
        }
    }
}

- (void)onCEFKeyDown:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        NSDictionary * params = (NSDictionary *)notification.userInfo;
        
        NSValue * eventData = params[@"data"];
        
        //NSLog(@"ui oncefkeydown");
        if (eventData) {
            NSEditorApi::CAscKeyboardDown * pData = (NSEditorApi::CAscKeyboardDown *)[eventData pointerValue];
            
            int keyCode = pData->get_KeyCode();
            if ( keyCode == 112 /*kVK_F1*/ && pData->get_IsShift() && pData->get_IsCtrl() ) {
                NSOpenPanel * openPanel = [NSOpenPanel openPanel];
                
                openPanel.canChooseDirectories = YES;
                openPanel.allowsMultipleSelection = NO;
                openPanel.canChooseFiles = NO;
                openPanel.allowedFileTypes = [ASCConstants images];
                //                openPanel.directoryURL = [NSURL fileURLWithPath:directory];
                
                [openPanel beginSheetModalForWindow:[NSApp mainWindow] completionHandler:^(NSInteger result){
                    [openPanel orderOut:self];
                    
                    if (result == NSFileHandlingPanelOKButton) {
                        NSString * pathToHelp = [[[openPanel directoryURL] path] stringByAppendingString: @"/apps"];
                        NSString * pathContents = [pathToHelp stringByAppendingString:@"/documenteditor/main/resources/help/en/Contents.json"];
                        
                        NSAlert * alert = [[NSAlert alloc] init];
                        if ( [[NSFileManager defaultManager] fileExistsAtPath:pathContents] ) {
                            [[NSUserDefaults standardUserDefaults] setValue:pathToHelp forKey:@"helpUrl"];
                            [[ASCEditorJSVariables instance] setVariable:@"helpUrl" withString:pathToHelp];
                            [[ASCEditorJSVariables instance] apply];
                            
                            [alert setMessageText:@"Successfully"];
                        } else {
                            [alert setMessageText:@"Failed"];
                        }
                        [alert runModal];
                    }
                }];
            } else
            if ( keyCode == 9 ) { // Tab
                if ( pData->get_IsCtrl() ) {
                    NSWindow *keyWindow = [NSApp keyWindow];
                    if (keyWindow && [keyWindow isKindOfClass:[ASCTitleWindow class]]) {
                        ASCCommonViewController * controller = (ASCCommonViewController *)keyWindow.contentViewController;
                        if ( pData->get_IsShift() ) {
                            [controller.tabsControl selectPreviouseTab];
                        } else {
                            [controller.tabsControl selectNextTab];
                        }
                    }
                }
            } else
            if ( keyCode == 191 && pData->get_IsCommandMac() && !pData->get_IsShift() && !pData->get_IsCtrl() && !pData->get_IsAlt() ) {
                // Cmd+/ toggle WO-style Keyboard Shortcuts cheat sheet (zero conflict with MS Office)
                [self onMenuShowShortcuts:nil];
            } else
            if ( (keyCode == 219 || keyCode == 221) && pData->get_IsCommandMac() && pData->get_IsShift() && !pData->get_IsCtrl() && !pData->get_IsAlt() ) {
                // Cmd+Shift+[ / Cmd+Shift+] switch previous / next tab
                ASCCommonViewController * controller = [self _mainCommonController];
                if (keyCode == 219) {
                    [controller.tabsControl selectPreviouseTab];
                } else {
                    [controller.tabsControl selectNextTab];
                }
            } else
            if ( keyCode == 84 && pData->get_IsCommandMac() && pData->get_IsShift() && !pData->get_IsCtrl() && !pData->get_IsAlt() ) {
                // Cmd+Shift+T reopen last closed tab
                [[self _mainCommonController] reopenLastClosedTab];
            } else
            if ( keyCode == 87 ) { // W
                // Handled by AppKit
//                if ( pData->get_IsCommandMac() ) {
//                    ASCTabView * tab = [self.tabsControl selectedTab];
//                    if ( tab and [self tabs:self.tabsControl willRemovedTab:tab] ) {
//                        [self.tabsControl removeTab:tab animated:NO];
//                    }
//                }
            } else
            if ( keyCode == 81 ) { // Q
                // Handled by AppKit
//                if ( pData->get_IsCommandMac() ) {
//                    [NSApp terminate:self];
//                }
            }
        }
    }
}

- (void)onCEFSaveBeforeSign:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        id json = notification.userInfo;
        
        NSString * viewId = json[@"viewId"];
        if (viewId) {
            CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
            
            int cefViewId = [viewId intValue];
            CCefView * cef = appManager->GetViewById(cefViewId);
            if (cef && cef->GetType() == cvwtEditor) {
                NSAlert *alert = [NSAlert new];
                [alert addButtonWithTitle:NSLocalizedString(@"Save", nil)];
                [[alert addButtonWithTitle:NSLocalizedString(@"Don't Save", nil)] setKeyEquivalent:@"\e"];
                [alert setMessageText:NSLocalizedString(@"Before signing the document, it must be saved.", nil)];
                [alert setInformativeText:NSLocalizedString(@"Save the document?", nil)];
                [alert setAlertStyle:NSAlertStyleWarning];
                
                NSInteger returnCode = [alert runModalSheet];
                
                NSEditorApi::CAscEditorSaveQuestion * pEventData = new NSEditorApi::CAscEditorSaveQuestion();
                NSEditorApi::CAscMenuEvent* pEvent = new NSEditorApi::CAscMenuEvent(ASC_MENU_EVENT_TYPE_DOCUMENTEDITORS_SAVE_YES_NO);
                
                pEventData->put_Value(returnCode == NSAlertFirstButtonReturn);
                pEvent->m_pData = pEventData;
                
                cef->Apply(pEvent);
            }
        }
    }
}

- (void)printOperationDidRun:(NSPrintOperation *)printOperation success:(BOOL)success contextInfo:(void *)contextInfo {
    if (m_pContext) {
        m_pContext->EndPaint();
        
        m_pContext->Release();
        m_pContext = nullptr;
    }
}

- (void)onCEFOnBeforePrintEnd:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        //        NSNumber * viewId       = notification.userInfo[@"viewId"];
        //        NSNumber * pagesCount   = notification.userInfo[@"countPages"];
        //        NSNumber * pagesCount   = notification.userInfo[@"currentPage"];
        NSString * options      = notification.userInfo[@"options"];
        
        NSDictionary * nameLocales = [options dictionary];
        NSLog(@"options: %@", nameLocales);
        
        CAscApplicationManager * appManager = [NSAscApplicationWorker getAppManager];
        
        // using synchronization to be sure that flag `ASCPrinterContext::isCurrentlyPrinting` is correctly handled
        static dispatch_queue_t printQueue = dispatch_queue_create(NULL, NULL);
        dispatch_sync(printQueue, ^{
            if (appManager && !ASCPrinterContext::isCurrentlyPrinting) {
                m_pContext = new ASCPrinterContext(appManager);
                //            m_pContext->BeginPaint([viewId intValue], [pagesCount intValue], self, @selector(printOperationDidRun:success:contextInfo:));
                m_pContext->BeginPaint(notification.userInfo, self, @selector(printOperationDidRun:success:contextInfo:));
            }
        });
    }
}

- (void)onSettingsNeedRestart:(NSNotification *)notification {
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.5 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
        NSAlert *alert = [[NSAlert alloc] init];
        [alert addButtonWithTitle:NSLocalizedString(@"Yes", nil)];
        [[alert addButtonWithTitle:NSLocalizedString(@"No", nil)] setKeyEquivalent:@"\e"];
        [alert setMessageText:NSLocalizedString(@"You must restart the application for the settings to take effect.", nil)];
        [alert setAlertStyle:NSAlertStyleInformational];

        NSInteger result = [alert runModal];
        if (result == NSAlertFirstButtonReturn) {
            self.needsRestart = YES;
            [NSApp terminate:self];
        }
    });
}

-(void)onRecoveryFiles:(NSNotification *)notification {
    if (notification && notification.userInfo) {
        NSDictionary * params = (NSDictionary *)notification.userInfo;
        NSString * sfiles = params[@"files"];
        NSError * err = nil;
        NSArray * arrfiles = [NSJSONSerialization JSONObjectWithData:[sfiles dataUsingEncoding:NSUTF8StringEncoding]
                                                             options:0
                                                               error:&err];
        for (NSDictionary * f in arrfiles) {
            NSNotification * n = [NSNotification notificationWithName:CEFEventNameCreateTab
                                                               object:nil
                                                             userInfo:@{
                @"action"  : @(ASCTabActionOpenLocalRecoverFile),
                @"active"  : @(YES),
                @"fileId"  : f[@"id"],
                @"path"    : f[@"path"]
            }];
            [self onCEFCreateTab:n];
        }
    }
}

#pragma mark -
#pragma mark Tab Attachment Support

- (ASCTitleBarController *)titleBarController {
    ASCTitleWindowController *controller = (ASCTitleWindowController *)self.mainWindowController;
    return controller ? controller.titlebarController : nil;
}

- (void)pinWindowToTab:(ASCEditorWindow *)window atPoint:(NSPoint)screenPoint {
    ASCTitleBarController *titlebarController = [self titleBarController];
    if (titlebarController) {
        [titlebarController attachEditor:window.webView atScreenPoint:screenPoint];
        window.webView = nil;
        [window close];
    }
}

- (BOOL)isMainWindowCoveredByAnotherWindowAtPoint:(NSPoint)point ignoringWindow:(NSWindow *)window {
    ASCTitleBarController *titlebarController = [self titleBarController];
    if (!titlebarController) {
        return NO;
    }
    NSInteger mainWindowNumber = [titlebarController.view.window windowNumber];
    NSInteger current = [NSWindow windowNumberAtPoint:point belowWindowWithWindowNumber:[window windowNumber]];
    return (current != 0 && current != mainWindowNumber);
}

- (void)handleDropTimer {
    ASCTitleBarController *titlebarController = [self titleBarController];
    NSPoint currentCursor = [NSEvent mouseLocation];
    if (titlebarController &&
        ![self isMainWindowCoveredByAnotherWindowAtPoint:currentCursor ignoringWindow:self.dropEditorWindow] &&
        [titlebarController canPinTabAtPoint:currentCursor]) {
        if (NSEqualPoints(currentCursor, lastCursorPos)) {
            [self stopDropTimer];
            
            NSEventMask buttons = [NSEvent pressedMouseButtons];
            if (buttons & (1 << 0)) { // Left button pressed
                ASCEditorWindow *editorWindow = (ASCEditorWindow *)self.dropEditorWindow;
                [self pinWindowToTab:editorWindow atPoint:currentCursor];
            }
        } else {
            lastCursorPos = currentCursor;
        }
    } else {
        [self stopDropTimer];
    }
}

- (void)stopDropTimer {
    if (dropTimer && [dropTimer isValid]) {
        [dropTimer invalidate];
    }
    dropTimer = nil;
}

- (void)onEditorWindowEndMoving:(NSNotification *)notification {
    ASCTitleBarController *titlebarController = [self titleBarController];
    if (titlebarController) {
        titlebarController.tabsControl.tabPinAllowed = YES;
    }
}

- (void)validateDrop:(NSWindow *)editorWindow {
    ASCTitleBarController *titlebarController = [self titleBarController];
    if (!titlebarController) {
        return;
    }
    NSWindow *mainWindow = titlebarController.view.window;
    if (mainWindow && mainWindow.isVisible && !mainWindow.isMiniaturized) {
        self.dropEditorWindow = editorWindow;
        
        NSPoint pos = [NSEvent mouseLocation];
        if (![self isMainWindowCoveredByAnotherWindowAtPoint:pos ignoringWindow:editorWindow] &&
            [titlebarController canPinTabAtPoint:pos]) {
            if (!dropTimer) {
                dropTimer = [NSTimer scheduledTimerWithTimeInterval:0.15
                                                             target:self
                                                           selector:@selector(handleDropTimer)
                                                           userInfo:nil
                                                            repeats:YES];
            }
            lastCursorPos = pos;
        } else {
            if (dropTimer) {
                [self stopDropTimer];
            }
        }
    }
}

- (void)onEditorWindowMoving:(NSNotification *)notification {
    NSWindow *editorWindow = notification.object;
    [self validateDrop:editorWindow];
}

#pragma mark -
#pragma mark Tab Detachment Support

- (NSWindow *)editorWindowFromCef:(NSView *)cefView withFrame:(NSRect)windowFrame {
    NSCefView *webView = (NSCefView *)cefView;
    
    NSDictionary *widgetInfo = @{@"widgetType": @"window", @"captionHeight": TOOLBTN_HEIGHT};
    [webView setParentWidgetInfoWithJson:[widgetInfo jsonString]];
            
    ASCEditorWindowController *windowController = [ASCEditorWindowController initWithFrame:windowFrame];
    [self.editorWindowControllers addObject:windowController];
    
    ASCEditorWindow *editorWindow = (ASCEditorWindow *)windowController.window;
    [editorWindow setTitleVisibility:NSWindowTitleHidden];
    [editorWindow setTitle:[webView.data title:YES]];
    
    NSViewController *contentViewController = windowController.contentViewController;
    if (contentViewController && contentViewController.view) {
        editorWindow.webView = webView;
        [contentViewController.view addSubview:webView];
        [webView autoPinEdgesToSuperviewEdges];
    }
    
    [editorWindow makeKeyAndOrderFront:nil];
    [editorWindow.contentView layoutSubtreeIfNeeded];
    [editorWindow displayIfNeeded];
    
    NSDictionary *windowFeatures = @{@"skiptoparea": TOOLBTN_HEIGHT, @"singlewindow": @YES};
    [webView sendCommand:@"window:features" withParam:[windowFeatures jsonString]];
    [webView sendCommand:@"editor:config" withParam:@"request"];
    [webView focus];
    
    return editorWindow;
}

- (void)dragDetachedTab:(NSView *)cefView atScreenPoint:(NSPoint)screenPoint withEvent:(NSEvent *)event {
    if (!self.mainWindowController) {
        return;
    }
    
    ASCTitleWindowController *mainWindowController = (ASCTitleWindowController *)self.mainWindowController;
    NSSize size = [mainWindowController normalFrame].size;
    CGFloat offsetX = [ASCLinguist isUILayoutDirectionRtl] ? size.width - 200 : 200;
    NSRect windowFrame = NSMakeRect(screenPoint.x - offsetX, screenPoint.y - size.height + 11, size.width, size.height);

    NSWindow *editorWindow = [self editorWindowFromCef:cefView withFrame:windowFrame];
    
    // Let the event loop process before starting drag to prevent window jerking
    [editorWindow performSelector:@selector(performWindowDragWithEvent:)
                       withObject:event
                       afterDelay:0.016];
}

#pragma mark -
#pragma mark Upgrade Support

- (void)onStartPageReady:(NSNotification *)notification {
#ifdef USE_ADDON_MODE
    if (self.upgradeInProgress) {
        return;
    }

    NSString *addonVersion = nil,
            *appVersion = [ASCAboutController fullAppVersion];
    BOOL isAddonInstalled = [[ASCAddonManager sharedManager] isInstalled:&addonVersion];
    NSDictionary *jsonObj = @{@"installed": @(isAddonInstalled),
                                @"restart": @([[ASCAddonManager sharedManager] restartRequired])};
    ASCApplicationManager::sendCommandTo(SEND_TO_ALL_START_PAGE, L"addon:status", [[jsonObj jsonString] stdwstring]);

    if (isAddonInstalled && addonVersion.length > 0 && ![addonVersion isEqualToString:appVersion]) {
        NSAlert *alert = [[NSAlert alloc] init];
        [alert addButtonWithTitle:NSLocalizedString(@"Yes", nil)];
        [[alert addButtonWithTitle:NSLocalizedString(@"No", nil)] setKeyEquivalent:@"\e"];
        [alert setMessageText:NSLocalizedString(@"The installed AI Tools component is incompatible with "
                                                 "this version of the application. Please update the AI "
                                                 "Tools component to continue.", nil)];
        [alert setAlertStyle:NSAlertStyleInformational];

        NSInteger code = [alert runModal];
        if (code == NSAlertFirstButtonReturn) {
            self.upgradeInProgress = YES;

            [self performSelector:@selector(showUpgradeDialogWithPage:)
                       withObject:@(ASCUpgradePageInstall)
                       afterDelay:0];
        }
    }
#else
    NSDictionary *jsonObj = @{@"integrated": @(true)};
    ASCApplicationManager::sendCommandTo(SEND_TO_ALL_START_PAGE, L"addon:status", [[jsonObj jsonString] stdwstring]);
#endif
}

- (void)onCEFAddonAction:(NSNotification *)notification {
    NSString *action = notification.userInfo[@"action"];
    if (!action) {
        return;
    }

#ifdef USE_ADDON_MODE
    if ([action isEqualToString:@"intro"]) {
        self.upgradeInProgress = YES;

        // Defer the dialog to the next main run loop iteration.
        [self performSelector:@selector(showUpgradeDialogWithPage:)
                   withObject:@(ASCUpgradePageIntro)
                   afterDelay:0];

    } else if ([action isEqualToString:@"install"]) {
        /* "accept and install" clicked */
        if (self.upgradeController) {
            [self.upgradeController showStartPage];

//            [[ASCAddonManager sharedManager] doAction:ASCAddonManagerActionInstall];
        }

    } else if ([action isEqualToString:@"postpone"]) {
        /* "may be later" clicked */
        if (self.upgradeController) {
            [self.upgradeController reject];
        }

    } else if ([action isEqualToString:@"disable"]) {
        /* "don't show again" clicked */
        if (self.upgradeController) {
            [self.upgradeController reject];
        }
        ASCApplicationManager::sendCommandTo(SEND_TO_ALL_START_PAGE, L"addon:action", L"disable");

    } else if ([action isEqualToString:@"uninstall"]) {
        NSAlert *alert = [[NSAlert alloc] init];
        [[alert addButtonWithTitle:NSLocalizedString(@"No", nil)] setKeyEquivalent:@"\e"];
        [alert addButtonWithTitle:NSLocalizedString(@"Yes", nil)];
        [alert setMessageText:NSLocalizedString(@"Are you sure you want to uninstall ONLYOFFICE AI Tools?", nil)];
        [alert setInformativeText:NSLocalizedString(@"AI Tools features will be unavailable after uninstalling. All AI settings (including API keys) will not be removed.", nil)];
        [alert setAlertStyle:NSAlertStyleWarning];

        NSInteger code = [alert runModalSheet];
        if (code == NSAlertSecondButtonReturn) {
            self.upgradeInProgress = YES;
            [[ASCAddonManager sharedManager] doAction:ASCAddonManagerActionUninstall];
        }

    } else if ([action isEqualToString:@"restart"]) {
        /* clicked "restart now" after addon was installed */
        if (self.upgradeController) {
            [self.upgradeController accept:ASCUpgradeDialogResultRestartNow];
        }

    } else if ([action isEqualToString:@"close"]) {
        /* "close" clicked */
        if (self.upgradeController) {
            [self.upgradeController reject];
        }
    } else
#endif
    if ([action isEqualToString:@"askrestart"]) {
        NSAlert *alert = [[NSAlert alloc] init];
        [[alert addButtonWithTitle:NSLocalizedString(@"No", nil)] setKeyEquivalent:@"\e"];
        [alert addButtonWithTitle:NSLocalizedString(@"Yes", nil)];
        [[alert.buttons objectAtIndex:1] setAccessibilityFocused:YES];
        [alert setMessageText:@"You need to restart the application to finish ONLYOFFICE AI Tools installation.\nRestart now?"];
        [alert setAlertStyle:NSAlertStyleInformational];

        NSInteger code = [alert runModalSheet];
        if (code == NSAlertSecondButtonReturn) {
            self.needsRestart = YES;
            [NSApp terminate:self];
        }
    }
}

#ifdef USE_ADDON_MODE
- (void)onCEFAddonInstalling:(NSNotification *)notification {
    NSDictionary * params = (NSDictionary *)(notification.userInfo[@"info"]);
    if ( [params[@"status"] isEqual:@"downloaded"] ) {
        NSString *_tmpPath = params[@"tempfile"];
        if ([[ASCHelper fileMd5Hash:_tmpPath] isEqual:params[@"md5"]]) {
            NSString * ext = [_tmpPath pathExtension];
            if ([[_tmpPath pathExtension] isNotEqualTo:@".zip"]) {
                NSString *currPath = _tmpPath;
                _tmpPath = [currPath stringByAppendingPathExtension:@"zip"];

                NSError *err = nil;
                BOOL res = [[NSFileManager defaultManager] moveItemAtPath:currPath toPath:_tmpPath error:&err];
                if (!res || err) {
                    return;
                }
            }

            [[ASCAddonManager sharedManager] installFromBundle:_tmpPath];
        }
    }
}

- (void)onAddonUninstallFinished:(NSNotification *)notification {
    NSDictionary *jsonObj = @{@"installed": @([[ASCAddonManager sharedManager] isInstalled:nil]),
                                @"restart": @([[ASCAddonManager sharedManager] restartRequired])};
    ASCApplicationManager::sendCommandTo(SEND_TO_ALL_START_PAGE, L"addon:status", [[jsonObj jsonString] stdwstring]);

    self.upgradeInProgress = NO;
//    [self performSelector:@selector(showUpgradeDialogWithPage:)
//               withObject:@(ASCUpgradePageComplete)
//               afterDelay:0];
    NSAlert *alert = [[NSAlert alloc] init];
    [alert addButtonWithTitle:NSLocalizedString(@"Restart now", nil)];
    [alert addButtonWithTitle:NSLocalizedString(@"I'll do it later", nil)];
    [alert setMessageText:NSLocalizedString(@"ONLYOFFICE AI Tools successfully uninstalled", nil)];
    [alert setInformativeText:NSLocalizedString(@"Application needs to restart", nil)];
    [alert setAlertStyle:NSAlertStyleInformational];
    NSInteger result = [alert runModal];
    if (result == NSAlertFirstButtonReturn) {
        self.needsRestart = YES;
        [NSApp terminate:self];
    }
}

- (void)showUpgradeDialogWithPage:(NSNumber *)page {
    [self showUpgradeDialog:[self getMainWindow] page:(ASCUpgradePage)page.integerValue];
}

- (void)showUpgradeDialog:(NSWindow *)parentWindow page:(ASCUpgradePage)page {
    NSStoryboard *storyboard = [NSStoryboard storyboardWithName:@"Upgrade-Dialog" bundle:nil];
    NSWindowController *windowController = [storyboard instantiateControllerWithIdentifier:@"ASCUpgradeWindowControllerId"];
    ASCUpgradeController *upgradeController = (ASCUpgradeController *)windowController.contentViewController;
    upgradeController.initialPage = page;

    id progressObserver = [[NSNotificationCenter defaultCenter]
                                       addObserverForName:ASCAddonManagerProgressChangedNotification
                                                   object:nil
                                                    queue:[NSOperationQueue mainQueue]
                                               usingBlock:^(NSNotification *note) {
        NSNumber *progress = note.userInfo[@"progress"];
        [upgradeController setProgress:[progress integerValue]];
    }];

    id installObserver = [[NSNotificationCenter defaultCenter]
                                      addObserverForName:ASCAddonManagerInstallFinishedNotification
                                                  object:nil
                                                   queue:[NSOperationQueue mainQueue]
                                              usingBlock:^(NSNotification *note) {
        self.upgradeInProgress = NO;

        ASCAddonManagerResult result = (ASCAddonManagerResult)[note.userInfo[@"result"] integerValue];
        if (result == ASCAddonManagerResultSuccess) {
            [upgradeController showFinalPage];

            NSDictionary *jsonObj = @{@"installed": @([[ASCAddonManager sharedManager] isInstalled:nil]),
                                        @"restart": @([[ASCAddonManager sharedManager] restartRequired])};
            ASCApplicationManager::sendCommandTo(SEND_TO_ALL_START_PAGE, L"addon:status", [[jsonObj jsonString] stdwstring]);
        } else if (result == ASCAddonManagerResultDownloadAborted) {
            // Aborted
        } else {
            NSString *msg = [ASCAddonManager errorMessageForResult:result];
            [upgradeController showErrorPage:msg];
        }
    }];

    self.upgradeController = upgradeController;

    NSWindow *upgradeWindow = windowController.window;
    if (parentWindow) {
        NSRect parentFrame = parentWindow.frame;
        NSRect windowFrame = upgradeWindow.frame;
        CGFloat newX = parentFrame.origin.x + (parentFrame.size.width - windowFrame.size.width) / 2.0;
        CGFloat newY = parentFrame.origin.y + (parentFrame.size.height - windowFrame.size.height) / 2.0;
        [upgradeWindow setFrameOrigin:NSMakePoint(newX, newY)];
    } else {
        [upgradeWindow center];
    }

    [upgradeWindow makeKeyAndOrderFront:nil];
    NSInteger result = [upgradeController exec];
    self.upgradeController = nil;

    [[NSNotificationCenter defaultCenter] removeObserver:progressObserver];
    [[NSNotificationCenter defaultCenter] removeObserver:installObserver];

    switch (result) {
        case ASCUpgradeDialogResultRestartNow: {
            self.needsRestart = YES;
            [NSApp terminate:self];
            break;
        }
        case ASCUpgradeDialogResultRejected: {
            [[ASCAddonManager sharedManager] doAction:ASCAddonManagerActionStop];
            self.upgradeInProgress = NO;
            break;
        }
        case ASCUpgradeDialogResultRestartLater:
        default:
            break;
    }
}
#endif

@end
