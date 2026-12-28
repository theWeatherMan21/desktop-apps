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
//  ASCTabViewCell.m
//  ONLYOFFICE
//
//  Created by Alexander Yuzhin on 9/10/15.
//  Copyright (c) 2015 Ascensio System SIA. All rights reserved.
//

#import <QuartzCore/QuartzCore.h>
#import "ASCTabViewCell.h"
#import "NSColor+Extensions.h"
#import "NSImage+Extensions.h"
#import "ASCButtonCell.h"
#import "NSApplication+Extensions.h"
#import "ASCThemesController.h"
#import "ASCConstants.h"
#import "ASCSharedSettings.h"

static NSColor *dcWoAccentColorFromDefaults(void) {
    NSDictionary *prefs = [[NSUserDefaults standardUserDefaults] dictionaryForKey:kSettingsDocCenterPrefs];
    NSString *palette = [prefs[@"woPalette"] isKindOfClass:[NSString class]] ? prefs[@"woPalette"] : @"hermes";
    NSString *accent = [prefs[@"woAccent"] isKindOfClass:[NSString class]] ? prefs[@"woAccent"] : @"nous";
    BOOL isDark = [ASCThemesController isCurrentThemeDark];
    unsigned int rgb = isDark ? 0x8585ff : 0x0000f2;
    if ([palette isEqualToString:@"hermes"]) {
        if ([accent isEqualToString:@"violet"]) rgb = isDark ? 0xb79cff : 0x6d28d9;
        else if ([accent isEqualToString:@"pink"]) rgb = isDark ? 0xff80b0 : 0xb0124f;
        else if ([accent isEqualToString:@"red"]) rgb = isDark ? 0xff8080 : 0xc40d0d;
        else if ([accent isEqualToString:@"orange"]) rgb = isDark ? 0xff9a52 : 0xa33f00;
        else if ([accent isEqualToString:@"yellow"]) rgb = isDark ? 0xf2f200 : 0xb59f00;
        else if ([accent isEqualToString:@"green"]) rgb = isDark ? 0x3fd68a : 0x089e52;
        else if ([accent isEqualToString:@"cyan"]) rgb = isDark ? 0x00f2f2 : 0x008b8d;
    } else if ([palette isEqualToString:@"pine"]) rgb = isDark ? 0x0a84ff : 0x007aff;
    else if ([palette isEqualToString:@"github"]) rgb = isDark ? 0x58a6ff : 0x0969da;
    else if ([palette isEqualToString:@"vscode"]) rgb = isDark ? 0x4ea6f0 : 0x005fb8;
    else if ([palette isEqualToString:@"dracula"]) rgb = isDark ? 0xbd93f9 : 0x644ac9;
    else if ([palette isEqualToString:@"catppuccin"]) rgb = isDark ? 0xcba6f7 : 0x8839ef;
    else if ([palette isEqualToString:@"solarized"]) rgb = isDark ? 0x63c7c8 : 0x006c75;
    else if ([palette isEqualToString:@"nord"]) rgb = isDark ? 0x88c0d0 : 0x426580;
    else if ([palette isEqualToString:@"tokyo"]) rgb = isDark ? 0x7aa2f7 : 0x2959aa;
    else if ([palette isEqualToString:@"blue"]) rgb = isDark ? 0xa7caff : 0x285b90;
    else if ([palette isEqualToString:@"sand"]) rgb = isDark ? 0xf0bb94 : 0x814b31;
    return [NSColor colorWithSRGBRed:((rgb >> 16) & 0xFF) / 255.0
                               green:((rgb >> 8) & 0xFF) / 255.0
                                blue:(rgb & 0xFF) / 255.0
                               alpha:1.0];
}

@interface ASCTabViewCell()
@property (nonatomic) NSImageView * animatedImageView;
@property (nonatomic, weak) NSView * parentView;
@property (nonatomic, readonly) CALayer * loaderLayer;
@property (nonatomic, readonly) CABasicAnimation * loaderAnimation;
@end

@implementation ASCTabViewCell

@synthesize loaderLayer = _loaderLayer;
@synthesize loaderAnimation = _loaderAnimation;
@synthesize isProcessing = _isProcessing;
@synthesize isLight = _isLight;

#pragma mark - Properties

- (CALayer *)loaderLayer {
    if (_loaderLayer) {
        return _loaderLayer;
    }

    NSImage * loaderImage = [ASCThemesController isDarkWindowAppearance]
        ? [NSImage imageNamed:@"tab-loader-light"]
        : [NSImage imageNamed:@"tab-loader-dark"];

    if (nil == loaderImage || nil == self.parentView) {
        return nil;
    }

    CGFloat desiredScaleFactor = [[NSApp mainWindow] backingScaleFactor];
    CGFloat actualScaleFactor = [loaderImage recommendedLayerContentsScale:desiredScaleFactor];
    id layerContents = [loaderImage layerContentsForContentsScale:actualScaleFactor];
    NSSize size = [loaderImage size];
    CGRect rect = CGRectMake(
                             8,
                             (CGRectGetHeight(self.parentView.bounds) - size.width) * .5 - 1,
                             size.width,
                             size.height);


    CALayer * layer = [CALayer new];
//    layer.backgroundColor = NSColor.redColor.CGColor;
    layer.bounds = rect;
    layer.anchorPoint = CGPointMake(0.5, 0.5);
    layer.position = CGPointMake(CGRectGetMidX(rect), CGRectGetMidY(rect));
    layer.contents = layerContents;
    layer.contentsScale = actualScaleFactor;
    layer.contentsGravity = kCAGravityCenter;
    layer.zPosition = 1000;
    layer.hidden = !_isProcessing;

    _loaderLayer = layer;
    return _loaderLayer;
}

- (CABasicAnimation *)loaderAnimation {
    if (_loaderAnimation) {
        return _loaderAnimation;
    }

    CABasicAnimation * animation = [CABasicAnimation animationWithKeyPath:@"transform.rotation"];

    animation.fromValue = 0;
    animation.toValue = [NSNumber numberWithFloat: M_PI * 4];
    animation.duration = 2;
    animation.repeatCount = HUGE_VALF;
    animation.timingFunction = [CAMediaTimingFunction functionWithName:kCAMediaTimingFunctionLinear];
    animation.removedOnCompletion = true;

    _loaderAnimation = animation;

    return animation;
}

- (void)setIsProcessing:(BOOL)isProcessing {
    if (_isProcessing != isProcessing) {
        _isProcessing = isProcessing;
        _isProcessing ? [self startProcessing] : [self stopProcessing];
    }
}

- (void)setIsLight:(BOOL)isLight {
    if (_isLight != isLight) {
        _isLight = isLight;

        NSImage * loaderImage = isLight
            ? [NSImage imageNamed:@"tab-loader-dark"]
            : [NSImage imageNamed:@"tab-loader-light"];

        CGFloat desiredScaleFactor = [[NSApp mainWindow] backingScaleFactor];
        CGFloat actualScaleFactor = [loaderImage recommendedLayerContentsScale:desiredScaleFactor];

        id layerContents = [loaderImage layerContentsForContentsScale:actualScaleFactor];

        [self.loaderLayer setContents:layerContents];
        [self.loaderLayer setContentsScale:actualScaleFactor];

        [self updateCloseCell];
    }
}

#pragma mark - Lifecycle Methods

- (id)initTextCell:(NSString *)string {
    self = [super initTextCell:string];
    if (self) {
        [self setLineBreakMode:NSLineBreakByTruncatingTail];


        if (@available(macOS 10.13, *)) {
            self.inactiveColor          = [NSColor colorNamed:@"tab-inactiveColor"];
            self.activeColor            = [NSColor colorNamed:@"tab-activeColor"];
            self.hoverInactiveColor     = [NSColor colorNamed:@"tab-hoverInactiveColor"];
            self.hoverActiveColor       = [NSColor colorNamed:@"tab-hoverActiveColor"];
            self.clickColor             = [NSColor colorNamed:@"tab-clickColor"];
            self.activeTextColor        = [NSColor colorNamed:@"tab-activeTextColor"];
            self.inactiveTextColor      = [NSColor colorNamed:@"tab-inactiveTextColor"];
            self.inactiveBorderColor    = [NSColor colorNamed:@"tab-inactiveBorderColor"];
        } else {
            self.inactiveColor          = UIColorFromRGBA(0xe5e5e5, 0);
            self.activeColor            = UIColorFromRGBA(0x000000, 0.1);
            self.hoverInactiveColor     = UIColorFromRGBA(0x000000, 0.1);
            self.hoverActiveColor       = UIColorFromRGB(0xe5e5e5);
            self.clickColor             = UIColorFromRGB(0xe5e5e5);
            self.activeTextColor        = UIColorFromRGB(0x000000);
            self.inactiveTextColor      = UIColorFromRGB(0x000000);
            self.inactiveBorderColor    = UIColorFromRGBA(0x000000, 0);
        }

        _parentView = nil;
        _loaderLayer = nil;
        _loaderAnimation = nil;
    }

    if (_isProcessing) {
        [self startProcessing];
    }

    return self;
}

- (void)drawWithFrame:(NSRect)cellFrame inView:(NSView *)controlView {
//    [super drawWithFrame:cellFrame inView:controlView];

    self.parentView = controlView;

    CGFloat rectangleCornerRadius = 8;
    CGFloat tabSpacing = 2;
    
    // Color Declarations
    NSColor * color;
    BOOL isDarkApp = [ASCThemesController isCurrentThemeDark];
    
    if (self.state) {
        color = isDarkApp
            ? [NSColor colorWithSRGBRed:1.0 green:1.0 blue:1.0 alpha:0.13]
            : [NSColor colorWithSRGBRed:1.0 green:1.0 blue:1.0 alpha:0.78];
    } else {
        color = (self.isHover)
            ? (isDarkApp ? [NSColor colorWithSRGBRed:1.0 green:1.0 blue:1.0 alpha:0.07]
                         : [NSColor colorWithSRGBRed:0.07 green:0.08 blue:0.15 alpha:0.07])
            : self.inactiveColor;
    }

    self.isLight = !isDarkApp;

    // Luminous glass pill drawing (Hermes Portal style)
    NSRect rectangleRect = NSInsetRect(cellFrame, tabSpacing, 2);
    NSBezierPath* rectanglePath = [NSBezierPath bezierPathWithRoundedRect: rectangleRect
                                                                  xRadius: rectangleCornerRadius
                                                                  yRadius: rectangleCornerRadius];
    [color setFill];
    [rectanglePath fill];

    if (self.state) {
        NSColor *borderStroke = isDarkApp
            ? [NSColor colorWithSRGBRed:1.0 green:1.0 blue:1.0 alpha:0.16]
            : [NSColor colorWithSRGBRed:0.07 green:0.08 blue:0.15 alpha:0.10];
        [borderStroke setStroke];
        rectanglePath.lineWidth = 0.75;
        [rectanglePath stroke];

        // Crisp Hermes accent underline inside active tab
        NSColor *accentColor = dcWoAccentColorFromDefaults();
        CGFloat lineW = MAX(18.0, NSWidth(rectangleRect) - 24.0);
        NSRect accentRect = NSMakeRect(NSMinX(rectangleRect) + (NSWidth(rectangleRect) - lineW) * 0.5,
                                       NSMaxY(rectangleRect) - 2.2,
                                       lineW,
                                       2.0);
        NSBezierPath *accentPath = [NSBezierPath bezierPathWithRoundedRect:accentRect xRadius:1.0 yRadius:1.0];
        [accentColor setFill];
        [accentPath fill];
    }

    if (self.title) {
        [self drawTitle:[self attributedTitle] withFrame:cellFrame inView:controlView];
    }

    if (self.parentView && self.loaderLayer && self.loaderLayer.superlayer != self.parentView.layer) {
        [self.parentView.layer addSublayer:self.loaderLayer];
    }

    if (_isProcessing) {
        if ([self.loaderLayer animationForKey:@"rotateAnimation"] == nil) {
            [self startProcessing];
        }
    }

    if (self.image && self.imagePosition != NSNoImage) {
        if (!_isProcessing) {
            [self drawImage:self.image withFrame:cellFrame inView:controlView];
            [self stopProcessing];
        }
    }
}

- (void)startProcessing {
    self.loaderLayer.hidden = false;

    if ([self.loaderLayer animationForKey:@"rotateAnimation"]) {
        [self.loaderLayer removeAnimationForKey:@"rotateAnimation"];
        [self.loaderLayer removeFromSuperlayer];
    }

    if (self.parentView && self.loaderLayer && self.loaderLayer.superlayer != self.parentView.layer) {
        [self.parentView.layer addSublayer:self.loaderLayer];
    }

    [CATransaction begin];
    [self.loaderLayer addAnimation:self.loaderAnimation forKey:@"rotateAnimation"];
    [CATransaction commit];
}

- (void)stopProcessing {
    self.loaderLayer.hidden = true;
    
    if ([self.loaderLayer animationForKey:@"rotateAnimation"]) {
        [self.loaderLayer removeAnimationForKey:@"rotateAnimation"];
        [self.loaderLayer removeFromSuperlayer];
    }
}

- (NSCellStyleMask)highlightsBy {
    return NSNoCellMask;
}

- (void)drawImage:(NSImage *)image withFrame:(NSRect)frame inView:(NSView *)controlView {
    NSSize size = [image size];
    CGRect rect = CGRectMake(8, (CGRectGetHeight(frame) - size.width) * .5 - 1, size.width, size.height);
    if ( [self userInterfaceLayoutDirection] == NSUserInterfaceLayoutDirectionRightToLeft )
        rect.origin.x = frame.size.width - 8 - size.width;

    [super drawImage:image withFrame:rect inView:controlView];
}

- (NSRect)drawTitle:(NSAttributedString *)title withFrame:(NSRect)frame inView:(NSView *)controlView {
    CGFloat leftOffset  = 0.f;
    CGFloat rightOffset = 0.f;
    
    if (self.image) {
        leftOffset = 8 + self.image.size.width + 5;
    }
    
    if (self.closeButton) {
        rightOffset = CGRectGetHeight(self.closeButton.frame) * 1.5 + 2;
    }
    
    if ( [self userInterfaceLayoutDirection] == NSUserInterfaceLayoutDirectionRightToLeft ) {
        CGFloat t = leftOffset;
        leftOffset = rightOffset;
        rightOffset = t;
    }

    if (CGRectGetWidth(frame) - leftOffset - rightOffset > 15) {
        return [super drawTitle:title withFrame:CGRectMake(frame.origin.x + leftOffset, frame.origin.y, frame.size.width - rightOffset - leftOffset, frame.size.height) inView:controlView];
    } else {
        return [super drawTitle:[[NSAttributedString alloc] initWithString:@""] withFrame:CGRectZero inView:controlView];
    }
    
}

- (NSAttributedString *)attributedTitle {
    NSMutableAttributedString *attributedTitle  = [[super attributedTitle] mutableCopy];
    NSMutableParagraphStyle *paragraphStyle = [[NSParagraphStyle defaultParagraphStyle] mutableCopy];
    NSFont *font = [NSFont systemFontOfSize:11];
    NSColor *color = self.inactiveTextColor;

    if (self.state) {
        color = self.activeTextColor;
    }
    
    if ( [self userInterfaceLayoutDirection] == NSUserInterfaceLayoutDirectionRightToLeft )
        [paragraphStyle setAlignment:NSRightTextAlignment];
    else [paragraphStyle setAlignment:NSLeftTextAlignment];
    [paragraphStyle setLineBreakMode:NSLineBreakByTruncatingTail];
    
    [attributedTitle addAttributes:@{
                                     NSForegroundColorAttributeName:color,
                                     NSParagraphStyleAttributeName:paragraphStyle,
                                     NSFontAttributeName:font
                                     }
                             range:NSMakeRange(0, attributedTitle.length)];
    return attributedTitle;
}
//
//- (void)mouseEntered:(NSEvent *)theEvent {
//    [super mouseEntered:theEvent];
//}
//
//- (void)mouseExited:(NSEvent *)theEvent {
//    [super mouseExited:theEvent];
//}
//
//- (void)mouseMoved:(NSEvent *)theEvent {
//    [super mouseMoved:theEvent];
//}
//
//- (void)mouseDown:(NSEvent *)theEvent {
//    [super mouseDown:theEvent];
//}
//
//- (void)mouseUp:(NSEvent *)theEvent {
//    [super mouseUp:theEvent];
//}

- (void)updateCloseCell {
    NSEvent * event = [NSApp currentEvent];

    if (self.parentView) {
        [self.parentView setNeedsDisplay:YES];
    }

    ASCButtonCell * closeCell = [[self closeButton] cell];
    if (closeCell) {
        [closeCell mouseExited:event];
    }
}

@end
