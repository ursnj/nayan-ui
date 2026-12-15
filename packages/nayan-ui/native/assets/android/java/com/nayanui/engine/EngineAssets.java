package com.nayanui.engine;

import android.content.Context;
import android.content.res.Resources;
import android.net.Uri;
import com.facebook.react.modules.network.OkHttpClientProvider;
import java.io.ByteArrayOutputStream;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Iterator;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import okhttp3.CacheControl;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.ResponseBody;
import org.json.JSONObject;

/** Reads Metro release resources without a temporary file or an Expo module. */
public final class EngineAssets {
  private static final int MAX_BYTES = 128 * 1024 * 1024;
  private static final ExecutorService workers = Executors.newFixedThreadPool(2);
  private static volatile Context application;
  private static final class ImageNetwork {
    static final OkHttpClient client = OkHttpClientProvider.getOkHttpClient().newBuilder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(10, TimeUnit.SECONDS)
        .callTimeout(20, TimeUnit.SECONDS)
        .build();
    static final CacheControl bypassCache = new CacheControl.Builder().noCache().noStore().build();
  }
  private EngineAssets() {}
  static void remember(Context context) { application = context.getApplicationContext(); }

  public static void read(long token, String value) {
    workers.execute(() -> {
      byte[] bytes = null;
      String error = null;
      try (InputStream input = open(value); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
        byte[] chunk = new byte[16384];
        int count;
        int total = 0;
        while ((count = input.read(chunk)) != -1) {
          total += count;
          if (total > MAX_BYTES) throw new IOException("Asset exceeds the 128 MiB limit");
          output.write(chunk, 0, count);
        }
        bytes = output.toByteArray();
      } catch (Exception failure) {
        error = failure.getMessage() == null ? "Could not read asset" : failure.getMessage();
      } catch (OutOfMemoryError failure) {
        error = "Not enough memory to read asset";
      }
      nativeCompleted(token, bytes, error);
    });
  }

  static InputStream open(String value) throws IOException {
    Context context = application;
    if (context == null) throw new IOException("Engine asset context is unavailable");
    Uri uri = Uri.parse(value);
    String scheme = uri.getScheme();
    if (scheme == null) {
      if (value.startsWith("/")) return new FileInputStream(value);
      Resources resources = context.getResources();
      int id = resources.getIdentifier(value, "raw", context.getPackageName());
      if (id == 0) id = resources.getIdentifier(value, "drawable", context.getPackageName());
      if (id == 0) throw new IOException("Bundled asset was not found: " + value);
      // openRawResource returns the encoded bytes, even for density-qualified drawables.
      return resources.openRawResource(id);
    }
    if ("asset".equals(scheme)) return context.getAssets().open(value.substring("asset://".length()));
    if ("file".equals(scheme)) {
      String path = uri.getPath();
      if (path == null) throw new IOException("Invalid asset file URI");
      if (path.startsWith("/android_asset/")) return context.getAssets().open(path.substring("/android_asset/".length()));
      return new FileInputStream(path);
    }
    if ("content".equals(scheme) || "android.resource".equals(scheme)) {
      InputStream input = context.getContentResolver().openInputStream(uri);
      if (input == null) throw new IOException("Could not open asset URI");
      return input;
    }
    throw new IOException("Unsupported local asset URI: " + scheme);
  }

  /** Called by the Rust image worker, with encoded bytes returned directly to its decoder. */
  public static byte[] readImage(String json) throws Exception {
    JSONObject source = new JSONObject(json);
    String uri = source.getString("uri");
    String scheme = Uri.parse(uri).getScheme();
    if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
      try (InputStream input = open(uri)) { return readImageBytes(input); }
    }
    Request.Builder request = new Request.Builder().url(uri);
    JSONObject headers = source.optJSONObject("headers");
    if (headers != null) {
      for (Iterator<String> names = headers.keys(); names.hasNext();) {
        String name = names.next();
        request.header(name, headers.getString(name));
      }
    }
    try (Response response = ImageNetwork.client.newCall(request.cacheControl(ImageNetwork.bypassCache).build()).execute()) {
      if (!response.isSuccessful()) throw new IOException("Image request failed (HTTP " + response.code() + ")");
      ResponseBody body = response.body();
      if (body == null) throw new IOException("Could not read image");
      if (body.contentLength() > MAX_IMAGE_BYTES) throw new IOException("Image file exceeds 32 MiB");
      return readImageBytes(body.byteStream());
    }
  }

  private static final int MAX_IMAGE_BYTES = 32 * 1024 * 1024;

  private static byte[] readImageBytes(InputStream input) throws IOException {
    ByteArrayOutputStream output = new ByteArrayOutputStream();
    byte[] chunk = new byte[16384];
    int count;
    while ((count = input.read(chunk)) != -1) {
      if (count > MAX_IMAGE_BYTES - output.size()) throw new IOException("Image file exceeds 32 MiB");
      output.write(chunk, 0, count);
    }
    return output.toByteArray();
  }

  private static native void nativeCompleted(long token, byte[] bytes, String error);
}
