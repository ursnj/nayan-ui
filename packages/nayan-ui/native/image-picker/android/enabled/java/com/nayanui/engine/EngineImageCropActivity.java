package com.nayanui.engine;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorMatrixColorFilter;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.net.Uri;
import android.os.Bundle;
import android.util.Size;
import android.view.GestureDetector;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.ScaleGestureDetector;
import android.view.View;
import android.widget.Button;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import java.io.File;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import org.json.JSONObject;

/** Image editor with native gestures and color adjustments. */
public final class EngineImageCropActivity extends Activity {
  private static final String[] FILTERS = {"Original", "Black and white", "Sepia", "Vivid"};
  private static native float[] nativeColorMatrix(int preset, float brightness);
  private static WeakReference<EngineImageCropActivity> current = new WeakReference<>(null);
  private final ArrayList<View> buttons = new ArrayList<>();
  private Bitmap bitmap;
  private File source;
  private JSONObject options;
  private CropView preview;
  private ImageButton filter;
  private SeekBar brightness;
  private int preset;
  private boolean busy;
  private String owner;

  static void cancel(String owner) {
    EngineImageCropActivity activity = current.get();
    if (activity != null && (owner == null || owner.equals(activity.owner))) {
      activity.runOnUiThread(activity::cancelSelection);
    }
  }

  @Override public void onCreate(Bundle saved) {
    super.onCreate(saved);
    current = new WeakReference<>(this);
    owner = getIntent().getStringExtra("owner");
    try {
      File selected = new File(getIntent().getStringExtra("source")).getCanonicalFile();
      if (!selected.getParentFile().equals(EngineImagePicker.root(this).getCanonicalFile())) {
        throw new IllegalArgumentException("Invalid crop source");
      }
      source = selected;
      options = new JSONObject(getIntent().getStringExtra("options"));
    } catch (Exception error) {
      cancelSelection();
      return;
    }

    getWindow().setStatusBarColor(Color.BLACK);
    getWindow().setNavigationBarColor(Color.BLACK);
    WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    LinearLayout layout = new LinearLayout(this);
    layout.setOrientation(LinearLayout.VERTICAL);
    layout.setBackgroundColor(Color.BLACK);
    int margin = dp(16);
    layout.setPadding(margin, 0, margin, dp(8));
    ViewCompat.setOnApplyWindowInsetsListener(layout, (view, windowInsets) -> {
      var safe = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
      view.setPadding(safe.left + margin, safe.top, safe.right + margin, safe.bottom + dp(8));
      return windowInsets;
    });
    TextView title = new TextView(this);
    title.setText("Drag to position · Pinch to resize");
    title.setTextColor(Color.WHITE);
    title.setGravity(Gravity.CENTER);
    title.setPadding(0, margin, 0, dp(8));
    layout.addView(title);
    preview = new CropView();
    layout.addView(preview, new LinearLayout.LayoutParams(-1, 0, 1));

    LinearLayout tools = controlRow();
    addIconButton(tools, R.drawable.nayan_crop_rotate, "Rotate right", preview::rotate);
    addIconButton(tools, R.drawable.nayan_crop_flip, "Flip horizontally", preview::flip);
    filter = addIconButton(tools, R.drawable.nayan_crop_filter, "Filter", this::showFilters);
    ViewCompat.setStateDescription(filter, FILTERS[preset]);
    addIconButton(tools, R.drawable.nayan_crop_reset, "Reset", this::resetEdits);
    addControlRow(layout, tools);
    addBrightness(layout);
    LinearLayout actions = controlRow();
    Button cancel = addButton(actions, "Cancel", this::cancelSelection);
    addButton(actions, "Use photo", this::saveSelection);
    addControlRow(layout, actions);
    setContentView(layout);
    ViewCompat.requestApplyInsets(layout);

    setEditingEnabled(false);
    cancel.setEnabled(true);
    EngineImagePicker.worker.execute(() -> {
      try {
        Bitmap loaded = EngineImagePicker.decode(source, options.optInt("maxDimension", 4096));
        runOnUiThread(() -> {
          if (isFinishing() || isDestroyed()) {
            loaded.recycle();
            return;
          }
          bitmap = loaded;
          preview.resetCrop();
          setEditingEnabled(true);
        });
      } catch (Exception | OutOfMemoryError error) {
        runOnUiThread(this::cancelSelection);
      }
    });
  }

  private int dp(int points) {
    return Math.round(points * getResources().getDisplayMetrics().density);
  }

  private LinearLayout controlRow() {
    LinearLayout row = new LinearLayout(this);
    row.setGravity(Gravity.CENTER_VERTICAL);
    row.setBaselineAligned(false);
    return row;
  }

  private void addControlRow(LinearLayout editor, View row) {
    LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
    params.topMargin = dp(8);
    editor.addView(row, params);
  }

  private Button addButton(LinearLayout row, String title, Runnable action) {
    Button button = new Button(this);
    button.setText(title);
    button.setAllCaps(false);
    button.setPadding(dp(6), 0, dp(6), 0);
    addToolbarButton(row, button, action);
    return button;
  }

  private ImageButton addIconButton(LinearLayout row, int icon, String label, Runnable action) {
    ImageButton button = new ImageButton(this);
    button.setImageResource(icon);
    button.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
    button.setContentDescription(label);
    button.setPadding(dp(6), 0, dp(6), 0);
    addToolbarButton(row, button, action);
    return button;
  }

  private void addToolbarButton(LinearLayout row, View button, Runnable action) {
    button.setMinimumHeight(dp(48));
    button.setOnClickListener(view -> { if (!busy) action.run(); });
    LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(0, -2, 1);
    if (row.getChildCount() > 0) params.setMarginStart(dp(8));
    row.addView(button, params);
    buttons.add(button);
  }

  private void showFilters() {
    PopupMenu menu = new PopupMenu(this, filter);
    for (int index = 0; index < FILTERS.length; index++) {
      menu.getMenu().add(0, index, index, FILTERS[index]);
    }
    menu.getMenu().setGroupCheckable(0, true, true);
    menu.getMenu().getItem(preset).setChecked(true);
    menu.setOnMenuItemClickListener(item -> {
      if (!busy) {
        preset = item.getItemId();
        ViewCompat.setStateDescription(filter, FILTERS[preset]);
        updateColorPreview();
      }
      return true;
    });
    menu.show();
  }

  private void addBrightness(LinearLayout editor) {
    LinearLayout row = controlRow();
    ImageView icon = new ImageView(this);
    icon.setImageResource(R.drawable.nayan_crop_brightness);
    icon.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
    row.addView(icon, new LinearLayout.LayoutParams(dp(24), dp(24)));
    brightness = new SeekBar(this);
    brightness.setContentDescription("Brightness");
    brightness.setMinimumHeight(dp(44));
    brightness.setMax(100);
    brightness.setProgress(50);
    brightness.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
      @Override public void onProgressChanged(SeekBar bar, int value, boolean user) { updateColorPreview(); }
      @Override public void onStartTrackingTouch(SeekBar bar) {}
      @Override public void onStopTrackingTouch(SeekBar bar) {}
    });
    LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(0, -2, 1);
    params.setMarginStart(dp(12));
    row.addView(brightness, params);
    addControlRow(editor, row);
  }

  private void resetEdits() {
    preset = 0;
    ViewCompat.setStateDescription(filter, FILTERS[preset]);
    brightness.setProgress(50);
    updateColorPreview();
    preview.resetEdits();
  }

  private ColorMatrixColorFilter colorFilter() {
    float gain = .5f + brightness.getProgress() / 100f;
    if (preset == 0 && gain == 1) return null;
    float[] rgb = nativeColorMatrix(preset, gain);
    return new ColorMatrixColorFilter(new float[]{
      rgb[0], rgb[1], rgb[2], 0, 0,
      rgb[3], rgb[4], rgb[5], 0, 0,
      rgb[6], rgb[7], rgb[8], 0, 0,
      0, 0, 0, 1, 0
    });
  }

  private void updateColorPreview() {
    if (brightness == null) return;
    preview.imagePaint.setColorFilter(colorFilter());
    preview.invalidate();
  }

  private void setEditingEnabled(boolean enabled) {
    for (View button : buttons) button.setEnabled(enabled);
    brightness.setEnabled(enabled);
  }

  private void cancelSelection() {
    setResult(RESULT_CANCELED);
    finish();
  }

  private void saveSelection() {
    if (bitmap == null || preview.frame.isEmpty()) return;
    busy = true;
    setEditingEnabled(false);
    Size size = preview.outputSize();
    Matrix transform = preview.outputTransform(size);
    Bitmap original = bitmap;
    Paint outputPaint = new Paint(Paint.FILTER_BITMAP_FLAG);
    outputPaint.setColorFilter(colorFilter());
    EngineImagePicker.worker.execute(() -> {
      Bitmap edited = null;
      String asset = null;
      try {
        edited = Bitmap.createBitmap(size.getWidth(), size.getHeight(), Bitmap.Config.ARGB_8888);
        new Canvas(edited).drawBitmap(original, transform, outputPaint);
        asset = EngineImagePicker.save(this, edited, options).toString();
      } catch (Exception | OutOfMemoryError error) {
        // Keep the editor open for a retry if the activity is still present.
      } finally {
        if (edited != null) edited.recycle();
      }
      String result = asset;
      runOnUiThread(() -> finishSave(result));
    });
  }

  private void finishSave(String asset) {
    busy = false;
    if (isFinishing() || isDestroyed()) {
      if (asset != null) {
        try {
          new File(Uri.parse(new JSONObject(asset).getString("uri")).getPath()).delete();
        } catch (Exception ignored) {}
      }
      if (isDestroyed()) recycleBitmap();
      return;
    }
    if (asset == null) {
      setEditingEnabled(true);
      Toast.makeText(this, "Could not save edited image", Toast.LENGTH_SHORT).show();
      return;
    }
    setResult(RESULT_OK, new Intent().putExtra("asset", asset));
    finish();
  }

  private void recycleBitmap() {
    if (bitmap != null) {
      bitmap.recycle();
      bitmap = null;
    }
  }

  @Override public void onBackPressed() {
    if (!busy) cancelSelection();
  }

  @Override protected void onDestroy() {
    if (current.get() == this) current.clear();
    if (source != null) source.delete();
    if (!busy) recycleBitmap();
    super.onDestroy();
  }

  private final class CropView extends View {
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Paint imagePaint = new Paint(Paint.FILTER_BITMAP_FLAG);
    private final RectF frame = new RectF();
    private final Path cropCorners = new Path();
    private final Matrix previewTransform = new Matrix();
    private final ScaleGestureDetector zoom;
    private final GestureDetector drag;
    private float scale, base, x, y;
    private int turns;
    private boolean flipped;

    CropView() {
      super(EngineImageCropActivity.this);
      setContentDescription("Crop preview. Drag to position and pinch to resize.");
      zoom = new ScaleGestureDetector(getContext(), new ScaleGestureDetector.SimpleOnScaleGestureListener() {
        @Override public boolean onScale(ScaleGestureDetector detector) {
          if (bitmap == null || frame.isEmpty()) return false;
          float next = Math.max(base, Math.min(base * 8, scale * detector.getScaleFactor()));
          x = detector.getFocusX() - (detector.getFocusX() - x) * next / scale;
          y = detector.getFocusY() - (detector.getFocusY() - y) * next / scale;
          scale = next;
          updateTransform();
          return true;
        }
      });
      drag = new GestureDetector(getContext(), new GestureDetector.SimpleOnGestureListener() {
        @Override public boolean onDown(MotionEvent event) { return true; }
        @Override public boolean onScroll(MotionEvent first, MotionEvent next, float dx, float dy) {
          if (bitmap == null || zoom.isInProgress()) return true;
          x -= dx;
          y -= dy;
          updateTransform();
          return true;
        }
      });
    }

    private int imageWidth() { return turns % 2 == 0 ? bitmap.getWidth() : bitmap.getHeight(); }
    private int imageHeight() { return turns % 2 == 0 ? bitmap.getHeight() : bitmap.getWidth(); }

    void resetCrop() {
      if (bitmap == null || getWidth() == 0 || getHeight() == 0) return;
      var aspect = options.optJSONArray("aspect");
      double ratio = aspect == null ? 1 : aspect.optDouble(0, 1) / aspect.optDouble(1, 1);
      float width = (float)Math.min(getWidth(), Math.max(1, getHeight() - dp(16)) * ratio);
      float height = (float)(width / ratio);
      frame.set((getWidth() - width) / 2, (getHeight() - height) / 2, (getWidth() + width) / 2, (getHeight() + height) / 2);
      updateCropCorners();
      base = Math.max(frame.width() / imageWidth(), frame.height() / imageHeight());
      scale = base;
      x = frame.centerX() - imageWidth() * scale / 2;
      y = frame.centerY() - imageHeight() * scale / 2;
      updateTransform();
    }

    private void updateCropCorners() {
      cropCorners.rewind();
      float shortSide = Math.min(frame.width(), frame.height());
      float length = Math.min(dp(18), shortSide / 4);
      float inset = Math.min(dp(2), shortSide / 4);
      for (int corner = 0; corner < 4; corner++) {
        boolean right = (corner & 1) != 0;
        boolean bottom = (corner & 2) != 0;
        float left = right ? frame.right - inset : frame.left + inset;
        float top = bottom ? frame.bottom - inset : frame.top + inset;
        cropCorners.moveTo(left + (right ? -length : length), top);
        cropCorners.lineTo(left, top);
        cropCorners.lineTo(left, top + (bottom ? -length : length));
      }
    }

    void rotate() {
      turns = (turns + (flipped ? 3 : 1)) % 4;
      resetCrop();
    }

    void flip() {
      flipped = !flipped;
      x = frame.left + frame.right - x - imageWidth() * scale;
      updateTransform();
    }

    void resetEdits() {
      turns = 0;
      flipped = false;
      resetCrop();
    }

    private void updateTransform() {
      x = Math.min(frame.left, Math.max(frame.right - imageWidth() * scale, x));
      y = Math.min(frame.top, Math.max(frame.bottom - imageHeight() * scale, y));
      previewTransform.setTranslate(-bitmap.getWidth() / 2f, -bitmap.getHeight() / 2f);
      previewTransform.postScale(scale, scale);
      previewTransform.postRotate(turns * 90f);
      if (flipped) previewTransform.postScale(-1, 1);
      previewTransform.postTranslate(x + imageWidth() * scale / 2, y + imageHeight() * scale / 2);
      invalidate();
    }

    Size outputSize() {
      return new Size(Math.max(1, Math.round(frame.width() / scale)), Math.max(1, Math.round(frame.height() / scale)));
    }

    Matrix outputTransform(Size size) {
      Matrix result = new Matrix(previewTransform);
      result.postTranslate(-frame.left, -frame.top);
      result.postScale(size.getWidth() / frame.width(), size.getHeight() / frame.height());
      return result;
    }

    @Override protected void onSizeChanged(int w, int h, int oldw, int oldh) { resetCrop(); }

    @Override protected void onDraw(Canvas canvas) {
      super.onDraw(canvas);
      if (bitmap == null || frame.isEmpty()) return;
      canvas.drawBitmap(bitmap, previewTransform, imagePaint);
      paint.setColor(0x99000000);
      canvas.drawRect(0, 0, getWidth(), frame.top, paint);
      canvas.drawRect(0, frame.bottom, getWidth(), getHeight(), paint);
      canvas.drawRect(0, frame.top, frame.left, frame.bottom, paint);
      canvas.drawRect(frame.right, frame.top, getWidth(), frame.bottom, paint);
      paint.setStyle(Paint.Style.STROKE);
      paint.setStrokeCap(Paint.Cap.ROUND);
      paint.setStrokeJoin(Paint.Join.ROUND);
      paint.setColor(Color.BLACK);
      paint.setStrokeWidth(dp(5));
      canvas.drawPath(cropCorners, paint);
      paint.setColor(Color.WHITE);
      paint.setStrokeWidth(dp(3));
      canvas.drawPath(cropCorners, paint);
      paint.setStyle(Paint.Style.FILL);
    }

    @Override public boolean onTouchEvent(MotionEvent event) {
      if (!busy) {
        zoom.onTouchEvent(event);
        drag.onTouchEvent(event);
      }
      return true;
    }
  }
}
