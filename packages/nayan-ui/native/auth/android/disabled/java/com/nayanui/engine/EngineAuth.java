package com.nayanui.engine;

import com.facebook.react.bridge.ReactApplicationContext;
import org.json.JSONObject;

final class EngineAuth {
  interface Completion { void finish(String result); }

  EngineAuth(ReactApplicationContext context) {}
  static boolean isAvailable() { return false; }
  void dispose() {}
  void cancel(String owner) {}

  void request(JSONObject command, Completion complete) {
    complete.finish("{\"code\":\"ERR_SIGN_IN_UNAVAILABLE\",\"message\":\"Sign-in requires a native app build with the auth feature enabled.\"}");
  }
}
