#import <React/RCTView.h>
#import <React/RCTViewManager.h>
#import <UIKit/UIKit.h>

@interface NayanEngineKeyboardView : RCTView
@property(nonatomic, assign) BOOL enabled;
@property(nonatomic, assign) CGFloat keyboardOffset;
@property(nonatomic, copy) RCTDirectEventBlock onKeyboardFrame;
@end

@implementation NayanEngineKeyboardView {
  CGRect _keyboardFrame;
  BOOL _hasFrame, _receivedFrame;
  CGFloat _reportedInset, _reportedHeight, _reportedViewportHeight;
}

- (instancetype)initWithFrame:(CGRect)frame {
  if ((self = [super initWithFrame:frame])) {
    _enabled = YES;
    _keyboardOffset = -1;
    _reportedInset = _reportedHeight = _reportedViewportHeight = -1;
    NSNotificationCenter *notifications = NSNotificationCenter.defaultCenter;
    [notifications addObserver:self selector:@selector(keyboard:) name:UIKeyboardWillChangeFrameNotification object:nil];
    [notifications addObserver:self selector:@selector(keyboard:) name:UIKeyboardWillHideNotification object:nil];
  }
  return self;
}

- (void)dealloc {
  [NSNotificationCenter.defaultCenter removeObserver:self];
}

- (void)keyboard:(NSNotification *)notification {
  if (!self.window || [notification.userInfo[UIKeyboardIsLocalUserInfoKey] isEqual:@NO]) return;
  NSValue *frame = notification.userInfo[UIKeyboardFrameEndUserInfoKey];
  _receivedFrame = YES;
  _hasFrame = frame != nil && ![notification.name isEqualToString:UIKeyboardWillHideNotification];
  _keyboardFrame = frame.CGRectValue;
  NSTimeInterval duration = [notification.userInfo[UIKeyboardAnimationDurationUserInfoKey] doubleValue];
  UIViewAnimationOptions curve = (UIViewAnimationOptions)([notification.userInfo[UIKeyboardAnimationCurveUserInfoKey] unsignedIntegerValue] << 16);
  [self updateKeyboard:duration options:curve];
}

- (void)setEnabled:(BOOL)enabled {
  _enabled = enabled;
  [self setNeedsLayout];
}

- (void)setKeyboardOffset:(CGFloat)offset {
  _keyboardOffset = offset;
  [self setNeedsLayout];
}

- (void)setOnKeyboardFrame:(RCTDirectEventBlock)event {
  _onKeyboardFrame = [event copy];
  _reportedInset = _reportedHeight = _reportedViewportHeight = -1;
  [self setNeedsLayout];
}

- (void)didMoveToWindow {
  [super didMoveToWindow];
  if (!self.window) _hasFrame = _receivedFrame = NO;
  [self setNeedsLayout];
}

- (void)layoutSubviews {
  [super layoutSubviews];
  [self updateKeyboard:0 options:0];
}

- (void)updateKeyboard:(NSTimeInterval)duration options:(UIViewAnimationOptions)curve {
  UIWindow *window = self.window;
  if (!window) return;
  CGFloat inset = 0, height = 0;
  if (_enabled) {
    CGRect keyboard = CGRectNull;
    if (_hasFrame) keyboard = [window convertRect:_keyboardFrame fromCoordinateSpace:window.screen.coordinateSpace];
    else if (!_receivedFrame) {
      CGRect guide = self.keyboardLayoutGuide.layoutFrame;
      // The guide occupies the bottom safe area even while the keyboard is hidden.
      if (CGRectGetHeight(guide) > self.safeAreaInsets.bottom + 1) keyboard = [self convertRect:guide toView:window];
    }
    if (!CGRectIsNull(keyboard) && CGRectGetMaxY(keyboard) >= CGRectGetMaxY(window.bounds) - 1) {
      CGRect bounds = [self convertRect:self.bounds toView:window];
      CGRect covered = CGRectIntersection(window.bounds, keyboard);
      if (!CGRectIsNull(covered) && CGRectGetMaxX(covered) > CGRectGetMinX(bounds) && CGRectGetMinX(covered) < CGRectGetMaxX(bounds)) {
        height = CGRectGetHeight(covered);
        inset = MAX(0, MIN(CGRectGetHeight(bounds), (_keyboardOffset < 0 ? CGRectGetMaxY(bounds) : _keyboardOffset + CGRectGetHeight(bounds)) - CGRectGetMinY(covered)));
      }
    }
  }
  // The second React child holds the dock. UIKit moves it with the keyboard's own curve.
  NSArray<UIView *> *children = self.reactSubviews;
  UIView *dock = children.count > 1 ? children[1] : nil;
  if (dock && fabs(dock.transform.ty + inset) > 0.25) {
    void (^position)(void) = ^{ dock.transform = CGAffineTransformMakeTranslation(0, -inset); };
    if (duration > 0 && !UIAccessibilityIsReduceMotionEnabled()) {
      [UIView animateWithDuration:duration delay:0 options:curve | UIViewAnimationOptionBeginFromCurrentState | UIViewAnimationOptionAllowUserInteraction animations:position completion:nil];
    } else {
      [UIView performWithoutAnimation:position];
    }
  }
  if (UIAccessibilityIsReduceMotionEnabled()) duration = 0;
  CGFloat viewportHeight = CGRectGetHeight(self.bounds);
  if (_onKeyboardFrame && viewportHeight > 0 && (fabs(_reportedInset - inset) > 0.25 || fabs(_reportedHeight - height) > 0.25 || fabs(_reportedViewportHeight - viewportHeight) > 0.25)) {
    _reportedInset = inset;
    _reportedHeight = height;
    _reportedViewportHeight = viewportHeight;
    _onKeyboardFrame(@{ @"inset": @(inset), @"height": @(height), @"viewportHeight": @(viewportHeight), @"duration": @(duration * 1000) });
  }
}
@end

@interface NayanEngineKeyboardManager : RCTViewManager @end
@implementation NayanEngineKeyboardManager
RCT_EXPORT_MODULE(NayanEngineKeyboard)
- (UIView *)view { return [NayanEngineKeyboardView new]; }
RCT_EXPORT_VIEW_PROPERTY(enabled, BOOL)
RCT_EXPORT_VIEW_PROPERTY(keyboardOffset, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(onKeyboardFrame, RCTDirectEventBlock)
@end
