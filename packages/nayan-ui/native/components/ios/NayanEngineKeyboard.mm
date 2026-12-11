#import <React/RCTView.h>
#import <React/RCTViewManager.h>
#import <UIKit/UIKit.h>

@interface NayanEngineKeyboardView : RCTView
@property(nonatomic, assign) BOOL enabled;
@property(nonatomic, assign) CGFloat keyboardOffset;
@property(nonatomic, assign) NSInteger keyboardDismissRequest;
@property(nonatomic, copy) RCTDirectEventBlock onKeyboardFrame;
@end

@implementation NayanEngineKeyboardView {
  CGRect _keyboardFrame;
  BOOL _hasFrame;
  CGFloat _reportedInset, _reportedHeight, _reportedViewportHeight;
  BOOL _animating, _reportedAnimating;
  BOOL _reportedToolbarVisible;
  NSUInteger _transition;
}

- (instancetype)initWithFrame:(CGRect)frame {
  if ((self = [super initWithFrame:frame])) {
    _enabled = YES;
    _keyboardOffset = -1;
    _reportedInset = _reportedHeight = _reportedViewportHeight = -1;
    // Keep layout callbacks connected to changes in the keyboard guide, including
    // changes that arrive separately from the keyboard notifications.
    UILayoutGuide *keyboardPosition = [UILayoutGuide new];
    [self addLayoutGuide:keyboardPosition];
    [NSLayoutConstraint activateConstraints:@[
      [keyboardPosition.topAnchor constraintEqualToAnchor:self.keyboardLayoutGuide.topAnchor],
      [keyboardPosition.leadingAnchor constraintEqualToAnchor:self.leadingAnchor],
      [keyboardPosition.widthAnchor constraintEqualToConstant:0],
      [keyboardPosition.heightAnchor constraintEqualToConstant:0]
    ]];
    NSNotificationCenter *notifications = NSNotificationCenter.defaultCenter;
    [notifications addObserver:self selector:@selector(keyboard:) name:UIKeyboardWillChangeFrameNotification object:nil];
    [notifications addObserver:self selector:@selector(keyboard:) name:UIKeyboardWillHideNotification object:nil];
    [notifications addObserver:self selector:@selector(keyboard:) name:UIKeyboardDidChangeFrameNotification object:nil];
    [notifications addObserver:self selector:@selector(keyboard:) name:UIKeyboardDidHideNotification object:nil];
  }
  return self;
}

- (void)dealloc {
  [NSNotificationCenter.defaultCenter removeObserver:self];
}

- (void)keyboard:(NSNotification *)notification {
  if (!self.window || [notification.userInfo[UIKeyboardIsLocalUserInfoKey] isEqual:@NO]) return;
  if ([notification.object isKindOfClass:UIScreen.class] && notification.object != self.window.screen) return;
  BOOL hiding = [notification.name isEqualToString:UIKeyboardWillHideNotification] || [notification.name isEqualToString:UIKeyboardDidHideNotification];
  BOOL settled = [notification.name isEqualToString:UIKeyboardDidChangeFrameNotification] || [notification.name isEqualToString:UIKeyboardDidHideNotification];
  NSValue *frame = notification.userInfo[UIKeyboardFrameEndUserInfoKey];
  _hasFrame = frame != nil && !hiding;
  _keyboardFrame = frame.CGRectValue;
  NSTimeInterval duration = [notification.userInfo[UIKeyboardAnimationDurationUserInfoKey] doubleValue];
  if (settled || UIAccessibilityIsReduceMotionEnabled()) duration = 0;
  const NSUInteger transition = ++_transition;
  _animating = duration > 0;
  UIViewAnimationOptions curve = (UIViewAnimationOptions)([notification.userInfo[UIKeyboardAnimationCurveUserInfoKey] unsignedIntegerValue] << 16);
  [self updateKeyboard:duration options:curve];
  if (_animating) {
    __weak NayanEngineKeyboardView *weakView = self;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(duration * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
      NayanEngineKeyboardView *view = weakView;
      if (!view || view->_transition != transition) return;
      view->_animating = NO;
      [view updateKeyboard:0 options:0];
    });
  }
}

- (void)setEnabled:(BOOL)enabled {
  _enabled = enabled;
  [self setNeedsLayout];
}

- (void)setKeyboardOffset:(CGFloat)offset {
  _keyboardOffset = offset;
  [self setNeedsLayout];
}

- (void)setKeyboardDismissRequest:(NSInteger)request {
  if (_keyboardDismissRequest == request) return;
  _keyboardDismissRequest = request;
  if (request > 0) [self endEditing:YES];
}

- (void)setOnKeyboardFrame:(RCTDirectEventBlock)event {
  _onKeyboardFrame = [event copy];
  _reportedInset = _reportedHeight = _reportedViewportHeight = -1;
  [self setNeedsLayout];
}

- (void)didMoveToWindow {
  [super didMoveToWindow];
  if (!self.window) {
    _hasFrame = _animating = NO;
    ++_transition;
  }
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
  CGRect guide = self.keyboardLayoutGuide.layoutFrame;
  // The guide occupies the bottom safe area even while the keyboard is hidden.
  CGFloat guideHeight = CGRectGetHeight(guide) - self.safeAreaInsets.bottom;
  if (_enabled) {
    CGRect keyboard = CGRectNull;
    if (_animating) {
      if (_hasFrame) {
        CGRect target = [window convertRect:_keyboardFrame fromCoordinateSpace:window.screen.coordinateSpace];
        if (CGRectGetMaxY(target) >= CGRectGetMaxY(window.bounds) - 1) keyboard = target;
      }
    } else if (guideHeight > 1) {
      keyboard = [self convertRect:guide toView:window];
    }
    if (!CGRectIsNull(keyboard)) {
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
  BOOL animating = _enabled && _animating;
  // A hardware keyboard can leave the shortcuts bar docked above the safe area.
  // Once shown, the toolbar can follow an active transition between keyboards.
  BOOL toolbarVisible = _enabled && guideHeight >= 80 && height - window.safeAreaInsets.bottom >= 80
      && (!animating || _reportedToolbarVisible);
  if (_onKeyboardFrame && viewportHeight > 0 && (fabs(_reportedInset - inset) > 0.25 || fabs(_reportedHeight - height) > 0.25 || fabs(_reportedViewportHeight - viewportHeight) > 0.25 || animating != _reportedAnimating || toolbarVisible != _reportedToolbarVisible)) {
    _reportedInset = inset;
    _reportedHeight = height;
    _reportedViewportHeight = viewportHeight;
    _reportedAnimating = animating;
    _reportedToolbarVisible = toolbarVisible;
    _onKeyboardFrame(@{ @"inset": @(inset), @"height": @(height), @"viewportHeight": @(viewportHeight), @"duration": @(duration * 1000), @"animating": @(animating), @"toolbarVisible": @(toolbarVisible) });
  }
}
@end

@interface NayanEngineKeyboardManager : RCTViewManager @end
@implementation NayanEngineKeyboardManager
RCT_EXPORT_MODULE(NayanEngineKeyboard)
- (UIView *)view { return [NayanEngineKeyboardView new]; }
RCT_EXPORT_VIEW_PROPERTY(enabled, BOOL)
RCT_EXPORT_VIEW_PROPERTY(keyboardOffset, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(keyboardDismissRequest, NSInteger)
RCT_EXPORT_VIEW_PROPERTY(onKeyboardFrame, RCTDirectEventBlock)
@end
