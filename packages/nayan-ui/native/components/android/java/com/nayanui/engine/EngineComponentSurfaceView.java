package com.nayanui.engine;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.SurfaceTexture;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.os.Process;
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
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** UI-only surface: participates in normal native draw order, clipping and navigation overlays.
 * Games keep EngineSurfaceView and its direct-to-compositor frame path. */
public final class EngineComponentSurfaceView extends FrameLayout implements TextureView.SurfaceTextureListener, Choreographer.FrameCallback {
  private static final Handler MAIN = new Handler(Looper.getMainLooper());

  /** Keep GPU work and surface ownership serialized without blocking Android's input thread. */
  private static final class RenderThread {
    private static final Handler HANDLER = start();

    private static Handler start() {
      HandlerThread thread = new HandlerThread("Nayan UI render", Process.THREAD_PRIORITY_DISPLAY);
      thread.start();
      return new Handler(thread.getLooper());
    }
  }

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
  private boolean frameInFlight;
  private boolean frameHasPendingInput;
  private int frameGeneration;
  private volatile Runnable completedFrame;
  private final Runnable applyFrameCompletion = this::applyCompletedFrame;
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
    int previous = surfaceId;
    if (previous >= 0) RenderThread.HANDLER.post(() -> detach(previous));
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
    int target = surfaceId, width = getWidth(), height = getHeight();
    Surface window = surface;
    RenderThread.HANDLER.post(() -> EngineSurfaceView.nativeAttach(target, window, width, height, true));
    start();
  }
  private void start() {
    if (!ticking && drawingId >= 0 && surfaceId >= 0 && surface != null && isAttachedToWindow() && isShown() && hasWindowFocus()) {
      ticking = true;
      int document = drawingId;
      RenderThread.HANDLER.post(() -> EngineSurfaceView.nativeDrawingInvalidate(document));
      Choreographer.getInstance().postFrameCallback(this);
    }
  }
  private void stop() {
    if (!ticking) return;
    ticking = false;
    frameGeneration++;
    Choreographer.getInstance().removeFrameCallback(this);
    int document = drawingId;
    float x = touchX, y = touchY;
    RenderThread.HANDLER.post(() -> EngineSurfaceView.nativeDrawingTouch(document, 3, x, y, 1));
    if (pointer >= 0 && getParent() != null) getParent().requestDisallowInterceptTouchEvent(false);
    pointer = -1;
    frameHasPendingInput = false;
    pendingTouches.clear();
  }
  public void release() {
    releaseSurface(null);
    surfaceId = drawingId = -1;
  }
  private void releaseSurface(SurfaceTexture surfaceTexture) {
    stop();
    int target = surfaceId;
    Surface window = surface;
    surface = null;
    RenderThread.HANDLER.post(() -> {
      detach(target);
      if (window != null) window.release();
      if (surfaceTexture != null) surfaceTexture.release();
    });
  }
  @Override public void onSurfaceTextureAvailable(SurfaceTexture texture, int width, int height) {
    surface = new Surface(texture);
    attach();
  }
  @Override public void onSurfaceTextureSizeChanged(SurfaceTexture texture, int width, int height) { attach(); }
  @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture texture) {
    // The render thread releases the texture after any submitted frame and detach.
    releaseSurface(texture);
    return false;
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

  private List<Touch> takeFrameTouches() {
    if (frameHasPendingInput || pendingTouches.isEmpty()) return Collections.emptyList();
    List<Touch> touches = new ArrayList<>(3);
    boolean began = false, moved = false;
    while (!pendingTouches.isEmpty()) {
      Touch next = pendingTouches.peekFirst();
      // A drag needs distinct down, movement and release frames. Do not merge the next
      // contact into the release frame either: a new down resets egui's pointer state.
      if ((began && next.dragMove) || (moved && next.phase == 2)) break;
      touches.add(pendingTouches.removeFirst());
      began |= next.phase == 0;
      moved |= next.dragMove;
      if (next.phase == 2 || next.phase == 3) break;
    }
    return touches;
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
      if (index >= 0) {
        float x = event.getX(index) / density, y = event.getY(index) / density;
        boolean changed = x != touchX || y != touchY;
        touchX = x;
        touchY = y;
        if (action == MotionEvent.ACTION_UP && changed) queueTouch(1);
      }
      if (pointer >= 0) queueTouch(action == MotionEvent.ACTION_UP ? 2 : 3);
      pointer = -1; getParent().requestDisallowInterceptTouchEvent(false);
    }
    return true;
  }
  @Override public void doFrame(long time) {
    if (!ticking) return;
    // Register the next display tick before dispatching work. Posting from the
    // render completion can miss the next tick even when drawing finished in time.
    Choreographer.getInstance().postFrameCallback(this);
    applyCompletedFrame();
    if (!ticking || frameInFlight || drawingId < 0 || surface == null) return;
    int generation = frameGeneration, document = drawingId, target = surfaceId, color = background;
    float width = getWidth() / density, height = getHeight() / density;
    List<Touch> touches = takeFrameTouches();
    frameInFlight = true;
    RenderThread.HANDLER.post(() -> renderFrame(generation, document, target, width, height, color, touches));
  }

  private void renderFrame(int generation, int document, int target, float width, float height, int color, List<Touch> touches) {
    Trace.beginSection("Nayan UI render");
    try {
      for (Touch touch : touches) EngineSurfaceView.nativeDrawingTouch(document, touch.phase, touch.x, touch.y, 1);
      boolean presented = EngineSurfaceView.nativeDrawingPresent(document, target, width, height, color);
      byte[] data = presented ? EngineSurfaceView.nativeDrawingEvent(document) : null;
      String state = data == null ? null : new String(data, 1, data.length - 1, StandardCharsets.UTF_8);
      boolean hasEvents = data != null && data[0] != 0;
      completedFrame = () -> {
        frameInFlight = false;
        if (generation == frameGeneration) {
          // A missed presentation leaves this input for Rust's next pass. Wait before sending
          // the next phase so short swipes cannot collapse into a press and release in one frame.
          frameHasPendingInput = !presented && (frameHasPendingInput || !touches.isEmpty());
          if (state != null) emitDrawingChange(state, hasEvents);
        }
      };
      MAIN.post(applyFrameCompletion);
    } finally {
      Trace.endSection();
    }
  }

  private void applyCompletedFrame() {
    Runnable completion = completedFrame;
    if (completion == null) return;
    // The main thread is the only consumer and won't queue another render until it drains this slot.
    completedFrame = null;
    completion.run();
  }

  private void emitDrawingChange(String state, boolean hasEvents) {
    if (!(getContext() instanceof ReactContext)) return;
    ReactContext context = (ReactContext) getContext();
    EventDispatcher dispatcher = UIManagerHelper.getEventDispatcherForReactTag(context, getId());
    if (dispatcher != null) dispatcher.dispatchEvent(new EngineSurfaceView.DrawingChangeEvent(UIManagerHelper.getSurfaceId(context), getId(), drawingId, state, hasEvents));
  }
}
