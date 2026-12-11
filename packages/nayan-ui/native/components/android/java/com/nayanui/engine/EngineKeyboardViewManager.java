package com.nayanui.engine;

import androidx.annotation.NonNull;
import com.facebook.react.common.MapBuilder;
import com.facebook.react.uimanager.ThemedReactContext;
import com.facebook.react.uimanager.annotations.ReactProp;
import com.facebook.react.views.view.ReactViewGroup;
import com.facebook.react.views.view.ReactViewManager;
import java.util.Map;

public final class EngineKeyboardViewManager extends ReactViewManager {
  @NonNull @Override public String getName() { return "NayanEngineKeyboard"; }
  @NonNull @Override public ReactViewGroup createViewInstance(@NonNull ThemedReactContext context) {
    return new EngineKeyboardView(context);
  }
  @ReactProp(name = "enabled", defaultBoolean = true)
  public void setEnabled(ReactViewGroup view, boolean enabled) { ((EngineKeyboardView) view).setKeyboardEnabled(enabled); }
  @ReactProp(name = "keyboardOffset", defaultFloat = -1f)
  public void setKeyboardOffset(ReactViewGroup view, float offset) { ((EngineKeyboardView) view).setKeyboardOffset(offset); }
  @ReactProp(name = "keyboardDismissRequest", defaultInt = 0)
  public void setKeyboardDismissRequest(ReactViewGroup view, int request) { ((EngineKeyboardView) view).setKeyboardDismissRequest(request); }
  @Override public Map<String, Object> getExportedCustomDirectEventTypeConstants() {
    return MapBuilder.of("topKeyboardFrame", MapBuilder.of("registrationName", "onKeyboardFrame"));
  }
}
