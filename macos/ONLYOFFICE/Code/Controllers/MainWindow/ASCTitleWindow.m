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
//  ASCTitleWindow.m
//  ONLYOFFICE
//
//  Created by Alexander Yuzhin on 9/8/15.
//  Copyright (c) 2015 Ascensio System SIA. All rights reserved.
//

#import "ASCTitleWindow.h"
#import "ASCTitleWindowController.h"
#import "ASCConstants.h"
#import "ASCThemesController.h"

static NSColor *dcWoTintColorForPrefs(NSDictionary *prefs, BOOL isDark, CGFloat alpha) {
    NSString *palette = [prefs[@"woPalette"] isKindOfClass:[NSString class]] ? prefs[@"woPalette"] : @"hermes";
    NSString *accent = [prefs[@"woAccent"] isKindOfClass:[NSString class]] ? prefs[@"woAccent"] : @"nous";
    unsigned int rgb = isDark ? 0x0a0a17 : 0xeef0f8;
    if ([palette isEqualToString:@"pine"]) rgb = isDark ? 0x252527 : 0xececef;
    else if ([palette isEqualToString:@"github"]) rgb = isDark ? 0x010409 : 0xf6f8fa;
    else if ([palette isEqualToString:@"vscode"]) rgb = isDark ? 0x181818 : 0xf8f8f8;
    else if ([palette isEqualToString:@"dracula"]) rgb = isDark ? 0x21222c : 0xf2e9d2;
    else if ([palette isEqualToString:@"catppuccin"]) rgb = isDark ? 0x181825 : 0xe6e9ef;
    else if ([palette isEqualToString:@"solarized"]) rgb = isDark ? 0x00242e : 0xeee8d5;
    else if ([palette isEqualToString:@"nord"]) rgb = isDark ? 0x252a33 : 0xe5e9f0;
    else if ([palette isEqualToString:@"tokyo"]) rgb = isDark ? 0x16161e : 0xd5d6db;
    else if ([palette isEqualToString:@"blue"]) rgb = isDark ? 0x151f30 : 0xedf3fa;
    else if ([palette isEqualToString:@"sand"]) rgb = isDark ? 0x231c17 : 0xf6eee0;
    else if ([palette isEqualToString:@"hermes"]) {
        // Subtle hint of Hermes accent in glass tint
        if ([accent isEqualToString:@"violet"]) rgb = isDark ? 0x120d22 : 0xf1ecfb;
        else if ([accent isEqualToString:@"pink"]) rgb = isDark ? 0x1a0d16 : 0xf8edf2;
        else if ([accent isEqualToString:@"cyan"]) rgb = isDark ? 0x0a161c : 0xebf6f8;
        else if ([accent isEqualToString:@"green"]) rgb = isDark ? 0x0a1712 : 0xebf6f1;
    }
    CGFloat r = ((rgb >> 16) & 0xFF) / 255.0;
    CGFloat g = ((rgb >> 8) & 0xFF) / 255.0;
    CGFloat b = (rgb & 0xFF) / 255.0;
    return [NSColor colorWithSRGBRed:r green:g blue:b alpha:alpha];
}

@interface ASCTitleWindow()
@property (strong) NSTitlebarAccessoryViewController *dummyTitlebarAccessoryViewController;
@property (strong) NSView *woTitlebarGlassView;
@end

@implementation ASCTitleWindow

- (instancetype)initWithContentRect:(NSRect)contentRect styleMask:(NSWindowStyleMask)style backing:(NSBackingStoreType)backingStoreType defer:(BOOL)flag {
    self = [super initWithContentRect:contentRect styleMask:style backing:backingStoreType defer:flag];
    
    if (self) {
        [self initialize];
    }
    
    return self;
}

- (instancetype)initWithContentRect:(NSRect)contentRect styleMask:(NSWindowStyleMask)style backing:(NSBackingStoreType)backingStoreType defer:(BOOL)flag screen:(NSScreen *)screen {
    self = [super initWithContentRect:contentRect styleMask:style backing:backingStoreType defer:flag screen:screen];
    
    if (self) {
        [self initialize];
    }
    
    return self;
}

- (NSWindowTitleVisibility)titleVisibility {
    return NSWindowTitleHidden;
}

- (void) setFrame:(NSRect)frameRect display:(BOOL)flag {
    [super setFrame:frameRect display:flag];
    [[NSNotificationCenter defaultCenter] postNotificationName:ASCEventNameMainWindowSetFrame object:self];
}

- (void)setTitleBarHeight:(CGFloat)titleBarHeight {
    if (_dummyTitlebarAccessoryViewController) {
        [self removeTitlebarAccessoryViewControllerAtIndex:0];
    }
       
    NSVisualEffectView * view = [[NSVisualEffectView alloc] initWithFrame:NSMakeRect(0, 0, 10, titleBarHeight)];
    _dummyTitlebarAccessoryViewController = [NSTitlebarAccessoryViewController new];
    _dummyTitlebarAccessoryViewController.view = view;
    _dummyTitlebarAccessoryViewController.fullScreenMinHeight = titleBarHeight;
    [self addTitlebarAccessoryViewController:_dummyTitlebarAccessoryViewController];
}

- (void)initialize {
    if (@available(macOS 11, *)) {
        NSToolbar * customToolbar = [NSToolbar new];
        customToolbar.showsBaselineSeparator = false;
        self.titlebarAppearsTransparent = true;
        self.titleVisibility = NSWindowTitleHidden;
        self.toolbar = customToolbar;
    }
}

- (void)applyWoGlassPrefs:(NSDictionary *)prefs {
    NSString *scope = [prefs[@"woGlassScope"] isKindOfClass:[NSString class]] ? prefs[@"woGlassScope"] : @"sidebar";
    NSString *material = [prefs[@"woGlassMaterial"] isKindOfClass:[NSString class]] ? prefs[@"woGlassMaterial"] : @"liquid-glass";
    NSInteger intensity = prefs[@"woGlassIntensity"] ? [prefs[@"woGlassIntensity"] integerValue] : 32;
    if (intensity < 0) intensity = 0;
    if (intensity > 80) intensity = 80;

    BOOL isDark = [ASCThemesController isCurrentThemeDark];
    if ([prefs[@"appearance"] isKindOfClass:[NSString class]]) {
        isDark = [prefs[@"appearance"] isEqualToString:@"dark"];
    }
    BOOL enabled = ![scope isEqualToString:@"off"] && intensity > 0;

    if (self.woTitlebarGlassView) {
        [self.woTitlebarGlassView removeFromSuperview];
        self.woTitlebarGlassView = nil;
    }

    if (!enabled) {
        self.opaque = YES;
        self.alphaValue = 1.0;
        self.backgroundColor = [ASCThemesController currentThemeColor:windowBackgroundColor];
        return;
    }

    NSView *titlebar = [[self standardWindowButton:NSWindowCloseButton] superview];
    if (titlebar) {
        NSView *glassView = nil;
        CGFloat tintAlpha = MAX(0.08, MIN(0.42, (100.0 - intensity) / 210.0));

        if ([material isEqualToString:@"liquid-glass"] || [material isEqualToString:@"liquid-clear"]) {
            if (@available(macOS 26.0, *)) {
                NSGlassEffectView *g = [[NSGlassEffectView alloc] initWithFrame:titlebar.bounds];
                g.style = [material isEqualToString:@"liquid-clear"] ? NSGlassEffectViewStyleClear : NSGlassEffectViewStyleRegular;
                g.tintColor = dcWoTintColorForPrefs(prefs, isDark, tintAlpha);
                g.cornerRadius = 0.0;
                g.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
                glassView = g;
            }
        }

        if (!glassView) {
            NSVisualEffectView *vev = [[NSVisualEffectView alloc] initWithFrame:titlebar.bounds];
            vev.blendingMode = NSVisualEffectBlendingModeBehindWindow;
            vev.state = NSVisualEffectStateActive;
            if ([material isEqualToString:@"header"]) {
                vev.material = NSVisualEffectMaterialHeaderView;
            } else if ([material isEqualToString:@"under-window"] || [material isEqualToString:@"liquid-clear"]) {
                vev.material = NSVisualEffectMaterialUnderWindowBackground;
            } else if ([material isEqualToString:@"popover"]) {
                vev.material = NSVisualEffectMaterialPopover;
            } else {
                vev.material = NSVisualEffectMaterialTitlebar;
            }
            vev.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
            glassView = vev;
        }

        if (glassView) {
            [titlebar addSubview:glassView positioned:NSWindowBelow relativeTo:nil];
            self.woTitlebarGlassView = glassView;
        }
    }

    if ([scope isEqualToString:@"window"]) {
        // Gentle full-window translucency matched to WO intensity while keeping spreadsheet text crisp
        CGFloat winAlpha = 1.0 - (intensity * 0.00125); // 18->0.978, 32->0.96, 48->0.94, 64->0.92
        self.opaque = NO;
        self.alphaValue = MAX(0.90, MIN(0.99, winAlpha));
        self.backgroundColor = [NSColor clearColor];
    } else {
        self.opaque = YES;
        self.alphaValue = 1.0;
        self.backgroundColor = dcWoTintColorForPrefs(prefs, isDark, 1.0);
    }
}

- (void) performClose:(id)sender {
    ASCTitleWindowController *windowController = (ASCTitleWindowController *)self.windowController;
    if (!windowController || [windowController shouldPerformClose]) {
        [super performClose:sender];
    }
}

@end
