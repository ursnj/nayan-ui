use serde_json::Value;

pub fn validate(action: &str, options: &Value) -> Result<(), &'static str> {
    let nonempty = |key| {
        options[key]
            .as_str()
            .is_some_and(|value| !value.trim().is_empty())
    };
    if action == "auth.apple" {
        return if nonempty("nonce") {
            Ok(())
        } else {
            Err("An Apple sign-in nonce is required.")
        };
    }
    if !nonempty("webClientId") {
        return Err("A Google web client ID is required.");
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use std::ffi::CString;

    #[test]
    fn validates_native_sign_in_and_attaches_the_runtime_owner() {
        let prepare = |command: Value| {
            let command = command.to_string();
            let result = unsafe {
                crate::ffi::app_services::engine_app_services_prepare(
                    42,
                    command.as_ptr(),
                    command.len(),
                )
            };
            let json = unsafe { CString::from_raw(result) };
            serde_json::from_slice::<Value>(json.as_bytes()).unwrap()
        };
        let google =
            json!({"action":"auth.google","options":{"webClientId":"web","iosClientId":"ios"}});
        assert_eq!(prepare(google)["value"]["owner"], "42");
        let apple = json!({"action":"auth.apple","options":{"nonce":" exact nonce "}});
        assert_eq!(prepare(apple)["value"]["options"]["nonce"], " exact nonce ");
        for invalid in [
            json!({"action":"auth.google","options":{"webClientId":" "}}),
            json!({"action":"auth.apple","options":{"nonce":null}}),
        ] {
            assert_eq!(prepare(invalid)["ok"], false);
        }
    }
}
