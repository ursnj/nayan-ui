package com.nayanui.engine;

import android.view.View;
import android.view.ViewTreeObserver;
import androidx.annotation.NonNull;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsAnimationCompat;
import androidx.core.view.WindowInsetsCompat;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.ReactContext;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.uimanager.UIManagerHelper;
import com.facebook.react.uimanager.events.Event;
import com.facebook.react.views.view.ReactViewGroup;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Move the dock on the UI thread. Send only target geometry to the React layout. */
public final class EngineKeyboardView extends ReactViewGroup implements ViewTreeObserver.OnPreDrawListener {
  private static final int IME = WindowInsetsCompat.Type.ime();
  private final Set<WindowInsetsAnimationCompat> animations = new HashSet<>();
  private final int[] location = new int[2];
  private boolean keyboardEnabled = true;
  private float keyboardOffset = -1;
  private int target;
  private int current;
  private int reportedInset = -1;
  private int reportedHeight = -1;
  private int reportedViewportHeight = -1;
  private boolean reportedAnimating;
  private boolean reportedToolbarVisible;
  private int dismissRequest;
  private int navigationInset;
  private int fullWindowBottom;
  private int windowWidth;

  public EngineKeyboardView(ReactContext context) {
    super(context);
    ViewCompat.setOnApplyWindowInsetsListener(this, (view, insets) -> {
      target = insets.isVisible(IME) ? insets.getInsets(IME).bottom : 0;
      navigationInset = insets.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom;
      if (animations.isEmpty()) current = target;
      return insets;
    });
    ViewCompat.setWindowInsetsAnimationCallback(this, new WindowInsetsAnimationCompat.Callback(WindowInsetsAnimationCompat.Callback.DISPATCH_MODE_CONTINUE_ON_SUBTREE) {
      @Override public void onPrepare(@NonNull WindowInsetsAnimationCompat animation) {
        if ((animation.getTypeMask() & IME) != 0) animations.add(animation);
      }
      @NonNull @Override public WindowInsetsCompat onProgress(@NonNull WindowInsetsCompat insets, @NonNull List<WindowInsetsAnimationCompat> running) {
        if (!animations.isEmpty()) {
          current = insets.getInsets(IME).bottom;
          positionDock(overlap(current));
        }
        return insets;
      }
      @Override public void onEnd(@NonNull WindowInsetsAnimationCompat animation) {
        if (animations.remove(animation) && animations.isEmpty()) {
          current = target;
          invalidate();
        }
      }
    });
  }

  void setKeyboardEnabled(boolean enabled) {
    keyboardEnabled = enabled;
    invalidate();
  }

  void setKeyboardOffset(float offset) {
    keyboardOffset = Float.isFinite(offset) ? offset : -1;
    invalidate();
  }

  void setKeyboardDismissRequest(int request) {
    if (request == dismissRequest) return;
    dismissRequest = request;
    if (request <= 0) return;
    View editor = findFocus();
    if (editor == null) return;
    var insetsController = ViewCompat.getWindowInsetsController(editor);
    if (insetsController != null) insetsController.hide(IME);
    editor.clearFocus();
  }

  @Override protected void onAttachedToWindow() {
    super.onAttachedToWindow();
    getViewTreeObserver().addOnPreDrawListener(this);
    ViewCompat.requestApplyInsets(this);
  }

  @Override protected void onDetachedFromWindow() {
    getViewTreeObserver().removeOnPreDrawListener(this);
    animations.clear();
    target = current = fullWindowBottom = windowWidth = 0;
    reportedInset = reportedHeight = reportedViewportHeight = -1;
    positionDock(0);
    super.onDetachedFromWindow();
  }

  private int overlap(int imeHeight) {
    if (!keyboardEnabled || imeHeight <= 0 || fullWindowBottom <= 0) return 0;
    getLocationOnScreen(location);
    float top = keyboardOffset < 0 ? location[1] : keyboardOffset * getResources().getDisplayMetrics().density;
    return Math.max(0, Math.min(getHeight(), Math.round(top + getHeight() - (fullWindowBottom - imeHeight))));
  }

  private void positionDock(int inset) {
    View dock = getChildAt(1);
    if (dock != null && dock.getTranslationY() != -inset) dock.setTranslationY(-inset);
  }

  @Override public boolean onPreDraw() {
    int viewportHeight = getHeight();
    if (viewportHeight <= 0) return true;
    View root = getRootView();
    root.getLocationOnScreen(location);
    int rootBottom = location[1] + root.getHeight();
    if (windowWidth != root.getWidth()) {
      fullWindowBottom = 0;
      windowWidth = root.getWidth();
    }
    // Android may already resize the window on older devices. Compare against the
    // unoccluded window so only the part still covering this host is subtracted.
    if (target == 0 && animations.isEmpty()) fullWindowBottom = rootBottom;
    else if (fullWindowBottom == 0) fullWindowBottom = rootBottom;
    else fullWindowBottom = Math.max(fullWindowBottom, rootBottom);
    positionDock(overlap(current));
    int inset = overlap(target);
    int height = keyboardEnabled ? target : 0;
    boolean animating = keyboardEnabled && !animations.isEmpty();
    float density = getResources().getDisplayMetrics().density;
    // Use the visible IME as well as its destination. Suggestions can occupy an inset
    // even while a hardware keyboard is doing the typing.
    boolean toolbarVisible = Math.min(height, current) - navigationInset >= 80 * density;
    if (inset == reportedInset && height == reportedHeight && viewportHeight == reportedViewportHeight && animating == reportedAnimating && toolbarVisible == reportedToolbarVisible) return true;
    ReactContext context = (ReactContext) getContext();
    var dispatcher = UIManagerHelper.getEventDispatcherForReactTag(context, getId());
    if (dispatcher != null) {
      reportedInset = inset;
      reportedHeight = height;
      reportedViewportHeight = viewportHeight;
      reportedAnimating = animating;
      reportedToolbarVisible = toolbarVisible;
      double duration = animations.stream().mapToLong(WindowInsetsAnimationCompat::getDurationMillis).max().orElse(0);
      dispatcher.dispatchEvent(new KeyboardFrame(UIManagerHelper.getSurfaceId(this), getId(), inset / density, height / density, viewportHeight / density, Math.max(0, duration), animating, toolbarVisible));
    }
    return true;
  }

  private static final class KeyboardFrame extends Event<KeyboardFrame> {
    private final double inset;
    private final double height;
    private final double viewportHeight;
    private final double duration;
    private final boolean animating;
    private final boolean toolbarVisible;
    KeyboardFrame(int surface, int view, double inset, double height, double viewportHeight, double duration, boolean animating, boolean toolbarVisible) {
      super(surface, view);
      this.inset = inset;
      this.height = height;
      this.viewportHeight = viewportHeight;
      this.duration = duration;
      this.animating = animating;
      this.toolbarVisible = toolbarVisible;
    }
    @Override public String getEventName() { return "topKeyboardFrame"; }
    @Override protected WritableMap getEventData() {
      WritableMap data = Arguments.createMap();
      data.putDouble("inset", inset);
      data.putDouble("height", height);
      data.putDouble("viewportHeight", viewportHeight);
      data.putDouble("duration", duration);
      data.putBoolean("animating", animating);
      data.putBoolean("toolbarVisible", toolbarVisible);
      return data;
    }
  }
}
