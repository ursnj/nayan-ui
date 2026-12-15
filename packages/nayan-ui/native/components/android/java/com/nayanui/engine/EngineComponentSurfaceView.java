package com.nayanui.engine;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.SurfaceTexture;
import android.os.Trace;
import android.view.Choreographer;
import android.view.MotionEvent;
import android.view.Surface;
import android.view.TextureView;
import android.view.ViewConfiguration;
import android.widget.FrameLayout;
import com.facebook.react.bridge.ReactContext;
import com.facebook.react.uimanager.UIManagerHelper;
import com.facebook.react.uimanager.events.EventDispatcher;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;

/** UI-only surface: participates in normal native draw order, clipping and navigation overlays.
 * Games keep EngineSurfaceView and its direct-to-compositor frame path. */
public final class EngineComponentSurfaceView extends FrameLayout implements TextureView.SurfaceTextureListener, Choreographer.FrameCallback {
  private static final class Touch {
    final int phase;
    final float x, y;
    final boolean dragMove;

    Touch(int phase, float x, float y, boolean dragMove) {
      this.phase = phase;
      this.x = x;
      this.y = y;
      this.dragMove = dragMove;
    }
  }

  private int surfaceId = -1, drawingId = -1, background = 0xffffff;
  private Surface surface;
  private final TextureView texture;
  private boolean ticking;
  private boolean frameHasPendingInput;
  private final ArrayDeque<Touch> pendingTouches = new ArrayDeque<>();
  private final float density, touchSlop;
  private int pointer = -1;
  private float touchX, touchY, startX, startY;
  private boolean dragging;

  public EngineComponentSurfaceView(Context context) {
    super(context);
    density = context.getResources().getDisplayMetrics().density;
    touchSlop = ViewConfiguration.get(context).getScaledTouchSlop() / density;
    texture = new TextureView(context);
    texture.setOpaque(false);
    texture.setSurfaceTextureListener(this);
    addView(texture, new FrameLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  }
  public void setSurfaceId(int id) {
    if (id == surfaceId) return;
    stop();
    detach(surfaceId);
    surfaceId = id;
    attach();
  }
  public void setDrawingId(int id) {
    if (id == drawingId) return;
    stop();
    drawingId = id;
    start();
  }
  public void setDrawingBackground(int color) { background = color; }

  private static void detach(int id) {
    if (id >= 0) EngineSurfaceView.nativeDetach(id);
  }

  private void attach() {
    if (surfaceId < 0 || surface == null || !surface.isValid() || getWidth() == 0 || getHeight() == 0) return;
    EngineSurfaceView.nativeAttach(surfaceId, surface, getWidth(), getHeight(), true);
    start();
  }
  private void start() {
    if (!ticking && drawingId >= 0 && surfaceId >= 0 && surface != null && isAttachedToWindow() && isShown() && hasWindowFocus()) {
      ticking = true;
      EngineSurfaceView.nativeDrawingInvalidate(drawingId);
      Choreographer.getInstance().postFrameCallback(this);
    }
  }
  private void stop() {
    if (!ticking) return;
    ticking = false;
    Choreographer.getInstance().removeFrameCallback(this);
    if ((pointer >= 0 || frameHasPendingInput || !pendingTouches.isEmpty()) && drawingId >= 0) {
      EngineSurfaceView.nativeDrawingTouch(drawingId, 3, touchX, touchY, 1);
    }
    if (pointer >= 0 && getParent() != null) getParent().requestDisallowInterceptTouchEvent(false);
    pointer = -1;
    frameHasPendingInput = false;
    pendingTouches.clear();
  }
  public void release() {
    releaseSurface();
    surfaceId = drawingId = -1;
  }
  private void releaseSurface() {
    stop();
    detach(surfaceId);
    if (surface != null) surface.release();
    surface = null;
  }
  @Override public void onSurfaceTextureAvailable(SurfaceTexture texture, int width, int height) {
    surface = new Surface(texture);
    attach();
  }
  @Override public void onSurfaceTextureSizeChanged(SurfaceTexture texture, int width, int height) { attach(); }
  @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture texture) {
    releaseSurface();
    return true;
  }
  @Override public void onSurfaceTextureUpdated(SurfaceTexture texture) {}
  @Override public void onWindowFocusChanged(boolean focused) { super.onWindowFocusChanged(focused); if (focused) start(); else stop(); }
  @Override protected void onWindowVisibilityChanged(int visibility) {
    super.onWindowVisibilityChanged(visibility);
    if (visibility == VISIBLE) start(); else stop();
  }
  @Override protected void onVisibilityChanged(android.view.View changedView, int visibility) {
    super.onVisibilityChanged(changedView, visibility);
    // A drawer/tab may become visible without changing its window or receiving focus again.
    // Its first layout and texture attachment can have happened while an ancestor was hidden.
    if (visibility == VISIBLE) start(); else stop();
  }
  @Override protected void onAttachedToWindow() { super.onAttachedToWindow(); start(); }
  @Override protected void onDetachedFromWindow() { stop(); super.onDetachedFromWindow(); }
  @Override protected void dispatchDraw(Canvas canvas) {
    // FrameLayout can skip draw() when an ancestor is captured on a software canvas.
    if (!EngineCapture.drawTexture(canvas, texture) && !EngineBlurView.drawTexture(canvas, texture)) super.dispatchDraw(canvas);
  }
  @Override protected void onLayout(boolean changed, int left, int top, int right, int bottom) { texture.layout(0, 0, getWidth(), getHeight()); }

  private void queueTouch(int phase) {
    if (phase == 1) {
      float dx = touchX - startX, dy = touchY - startY;
      dragging |= dx * dx + dy * dy >= touchSlop * touchSlop;
      Touch last = pendingTouches.peekLast();
      if (last != null && last.phase == 1) pendingTouches.removeLast();
    }
    pendingTouches.addLast(new Touch(phase, touchX, touchY, phase == 1 && dragging));
  }

  private boolean applyFrameTouches() {
    if (pendingTouches.isEmpty()) return false;
    boolean began = false, moved = false;
    while (!pendingTouches.isEmpty()) {
      Touch next = pendingTouches.peekFirst();
      // egui measures motion between frames and ignores drags released in the same frame.
      // Give a queued swipe a frame with the pointer down before applying its movement.
      if ((began && next.dragMove) || (moved && next.phase == 2)) break;
      pendingTouches.removeFirst();
      EngineSurfaceView.nativeDrawingTouch(drawingId, next.phase, next.x, next.y, 1);
      if (next.phase == 1) moved |= next.dragMove;
      else {
        began = next.phase == 0;
        moved = false;
      }
    }
    return true;
  }

  @Override public boolean onTouchEvent(MotionEvent event) {
    if (!ticking) return false;
    int action = event.getActionMasked();
    if (action == MotionEvent.ACTION_DOWN) {
      pointer = event.getPointerId(0); touchX = event.getX()/density; touchY = event.getY()/density;
      startX = touchX; startY = touchY; dragging = false;
      getParent().requestDisallowInterceptTouchEvent(true);
      queueTouch(0);
    } else if (action == MotionEvent.ACTION_MOVE && pointer >= 0) {
      int index = event.findPointerIndex(pointer);
      if (index >= 0) {
        touchX = event.getX(index)/density; touchY = event.getY(index)/density;
        queueTouch(1);
      }
    } else if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL || action == MotionEvent.ACTION_POINTER_DOWN
        || (action == MotionEvent.ACTION_POINTER_UP && event.getPointerId(event.getActionIndex()) == pointer)) {
      int index = event.findPointerIndex(pointer);
      if (index >= 0) { touchX=event.getX(index)/density; touchY=event.getY(index)/density; }
      if (pointer >= 0) queueTouch(action == MotionEvent.ACTION_UP ? 2 : 3);
      pointer = -1; getParent().requestDisallowInterceptTouchEvent(false);
    }
    return true;
  }
  @Override public void doFrame(long time) {
    if (!ticking || drawingId < 0 || surface == null) return;
    Choreographer.getInstance().postFrameCallback(this);
    Trace.beginSection("Nayan UI frame");
    try {
      // Give each drag phase its own layout pass, even when the previous tick could not present.
      if (!frameHasPendingInput) frameHasPendingInput = applyFrameTouches();
      if (EngineSurfaceView.nativeDrawingPresent(drawingId, surfaceId, getWidth() / density, getHeight() / density, background)) {
        frameHasPendingInput = false;
        byte[] data = EngineSurfaceView.nativeDrawingEvent(drawingId);
        if (data != null) emitDrawingChange(new String(data, 1, data.length - 1, StandardCharsets.UTF_8), data[0] != 0);
      }
    } finally {
      Trace.endSection();
    }
  }

  private void emitDrawingChange(String state, boolean hasEvents) {
    if (!(getContext() instanceof ReactContext)) return;
    ReactContext context = (ReactContext) getContext();
    EventDispatcher dispatcher = UIManagerHelper.getEventDispatcherForReactTag(context, getId());
    if (dispatcher != null) dispatcher.dispatchEvent(new EngineSurfaceView.DrawingChangeEvent(UIManagerHelper.getSurfaceId(context), getId(), drawingId, state, hasEvents));
  }
}
