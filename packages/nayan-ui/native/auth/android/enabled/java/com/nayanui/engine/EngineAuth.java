package com.nayanui.engine;

import android.app.Activity;
import android.content.Intent;
import com.facebook.react.bridge.BaseActivityEventListener;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.common.LifecycleState;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.auth.api.signin.GoogleSignInStatusCodes;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.CommonStatusCodes;
import org.json.JSONObject;

/** Google provider UI and activity results. The app service calls this on the main thread. */
final class EngineAuth extends BaseActivityEventListener {
  interface Completion { void finish(String result); }

  private static final String CANCELLED = "{\"status\":\"cancelled\"}";
  private static int nextRequestCode = 0x4e00;

  private static final class Request {
    final String owner;
    final int code;
    final Completion complete;

    Request(String owner, int code, Completion complete) {
      this.owner = owner;
      this.code = code;
      this.complete = complete;
    }
  }

  private final ReactApplicationContext context;
  private Request pending;

  EngineAuth(ReactApplicationContext context) {
    this.context = context;
    context.addActivityEventListener(this);
  }

  static boolean isAvailable() { return true; }

  void dispose() {
    cancel(null);
    context.removeActivityEventListener(this);
  }

  void cancel(String owner) {
    if (pending != null && (owner == null || owner.equals(pending.owner))) finish(CANCELLED);
  }

  void request(JSONObject command, Completion complete) throws Exception {
    if (!"auth.google".equals(command.getString("action"))) {
      complete.finish(error("ERR_SIGN_IN_UNAVAILABLE", "Apple sign-in requires an iOS app build with the auth feature enabled."));
      return;
    }
    if (pending != null) {
      complete.finish(error("ERR_SIGN_IN_IN_PROGRESS", "A sign-in request is already in progress."));
      return;
    }
    Activity activity = context.getCurrentActivity();
    if (activity == null || activity.isFinishing() || activity.isDestroyed() || context.getLifecycleState() != LifecycleState.RESUMED) {
      complete.finish(error("ERR_SIGN_IN_ACTIVITY", "Google sign-in requires a foreground Android activity."));
      return;
    }
    if (GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(activity) != ConnectionResult.SUCCESS) {
      complete.finish(error("ERR_GOOGLE_PLAY_SERVICES", "Google Play Services is unavailable. Update it and try again."));
      return;
    }

    String clientId = command.getJSONObject("options").getString("webClientId");
    int code = nextRequestCode++;
    if (nextRequestCode > 0x4eff) nextRequestCode = 0x4e00;
    pending = new Request(command.getString("owner"), code, complete);
    try {
      GoogleSignInOptions settings = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
          .requestIdToken(clientId)
          .requestEmail()
          .build();
      activity.startActivityForResult(GoogleSignIn.getClient(activity, settings).getSignInIntent(), code);
    } catch (RuntimeException failure) {
      finish(error("ERR_GOOGLE_SIGN_IN", "Google sign-in could not open."));
    }
  }

  @Override public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {
    if (pending == null || requestCode != pending.code) return;
    finish(googleResult(resultCode, data));
  }

  private static String googleResult(int resultCode, Intent data) {
    if (data == null && resultCode == Activity.RESULT_CANCELED) return CANCELLED;
    try {
      GoogleSignInAccount account = GoogleSignIn.getSignedInAccountFromIntent(data).getResult(ApiException.class);
      String token = account == null ? null : account.getIdToken();
      if (token == null || token.isEmpty()) {
        return error("ERR_GOOGLE_ID_TOKEN", "Google did not return an identity token.");
      }
      return "{\"status\":\"success\",\"idToken\":" + JSONObject.quote(token) + "}";
    } catch (ApiException failure) {
      int code = failure.getStatusCode();
      if (code == GoogleSignInStatusCodes.SIGN_IN_CANCELLED || code == CommonStatusCodes.CANCELED) return CANCELLED;
      return error("ERR_GOOGLE_SIGN_IN", "Google sign-in failed (" + code + ").");
    } catch (RuntimeException failure) {
      return error("ERR_GOOGLE_SIGN_IN", "Google returned an unreadable sign-in result.");
    }
  }

  private void finish(String result) {
    Request request = pending;
    pending = null;
    request.complete.finish(result);
  }

  private static String error(String code, String message) {
    return "{\"code\":" + JSONObject.quote(code) + ",\"message\":" + JSONObject.quote(message) + "}";
  }
}
