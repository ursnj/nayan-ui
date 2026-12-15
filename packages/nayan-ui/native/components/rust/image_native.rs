//! Mobile image I/O and decoding on bounded workers. Rust owns request lifetimes and textures.
use super::{NativeImageRequest, image_decode};
use crate::assets::texture::Image;
use base64::Engine;
use serde_json::Value;
use std::sync::atomic::{AtomicUsize, Ordering};

const MAX_BYTES: usize = 32 * 1024 * 1024;
static WORKERS: AtomicUsize = AtomicUsize::new(0);

pub(crate) struct WorkerSlot;

impl WorkerSlot {
    pub fn reserve() -> Option<Self> {
        let mut active = WORKERS.load(Ordering::Relaxed);
        while active < 4 {
            match WORKERS.compare_exchange_weak(active, active + 1, Ordering::Relaxed, Ordering::Relaxed) {
                Ok(_) => return Some(Self),
                Err(current) => active = current,
            }
        }
        None
    }
}

impl Drop for WorkerSlot {
    fn drop(&mut self) {
        WORKERS.fetch_sub(1, Ordering::Relaxed);
    }
}

pub(crate) fn load(job: &NativeImageRequest) -> Result<Image, String> {
    let uri = job.source["uri"].as_str().ok_or("Missing image URI")?;
    let [width, height, fit] = job.decode;
    let decode = |bytes: &[u8]| {
        if bytes.len() > MAX_BYTES {
            return Err("Image file exceeds 32 MiB".into());
        }
        image_decode::decode(bytes, width, height, fit)
    };
    let cache = job.source["cache"].as_str().unwrap_or("default");
    let use_disk = job.source["assetModule"].is_null() && matches!(job.policy.as_str(), "disk" | "memory-disk");
    #[cfg(feature = "games")]
    let disk_key = use_disk.then(|| {
        let headers = job.source["headers"]
            .as_object()
            .cloned()
            .unwrap_or_default();
        format!(
            "source:component-image:{}",
            serde_json::json!([uri, headers])
        )
    });
    #[cfg(feature = "games")]
    if let Some(key) = disk_key.as_deref().filter(|_| cache != "reload")
        && let Some(bytes) = crate::assets::cache::read(key)
    {
        if let Ok(image) = decode(&bytes) {
            return Ok(image);
        }
        let _ = crate::assets::cache::remove(key);
    }
    if cache == "only-if-cached" && job.source["assetModule"].is_null() {
        return Err("No cached image is available".into());
    }
    let _ = use_disk;
    let bytes = if let Some((scheme, data)) = uri.split_once(':')
        && scheme.eq_ignore_ascii_case("data")
    {
        data_bytes(data)?
    } else {
        read(&job.source)?
    };
    let image = decode(&bytes)?;
    #[cfg(feature = "games")]
    if let Some(key) = disk_key {
        let _ = crate::assets::cache::write(&key, &bytes);
    }
    Ok(image)
}

fn data_bytes(data: &str) -> Result<Vec<u8>, String> {
    let (format, payload) = data.split_once(',').ok_or("Malformed image data URI")?;
    let base64 = format.ends_with(";base64");
    let limit = if base64 { MAX_BYTES.div_ceil(3) * 4 } else { MAX_BYTES };
    if payload.len() > limit * 3 {
        return Err("Image file exceeds 32 MiB".into());
    }
    let mut payload = payload.bytes();
    let mut bytes = Vec::new();
    let hex = |value: Option<u8>| {
        value
            .and_then(|byte| char::from(byte).to_digit(16))
            .ok_or("Malformed image data URI")
    };
    while let Some(byte) = payload.next() {
        if bytes.len() == limit {
            return Err("Image file exceeds 32 MiB".into());
        }
        bytes.push(if byte == b'%' {
            ((hex(payload.next())? << 4) | hex(payload.next())?) as u8
        } else {
            byte
        });
    }
    if base64 {
        return base64::engine::general_purpose::STANDARD
            .decode(bytes)
            .map_err(|error| error.to_string());
    }
    Ok(bytes)
}

#[cfg(target_os = "android")]
fn read(source: &Value) -> Result<Vec<u8>, String> {
    use jni::{
        Env, JavaVM, jni_sig, jni_str,
        objects::{JByteArray, JClass, JObject, JString, JValue},
        sys::jobject,
    };

    if !crate::android::is_initialized() {
        return Err("Android asset context is unavailable".into());
    }
    let context = ndk_context::android_context();
    // Initialized with the process VM and a global application context.
    let vm = unsafe { JavaVM::from_raw(context.vm().cast()) };
    vm.attach_current_thread(
        |env: &mut Env<'_>| -> jni::errors::Result<Result<Vec<u8>, String>> {
            let app = unsafe { JObject::from_raw(env, context.context() as jobject) };
            let result = env.with_local_frame(16, |env| {
                let loader = env
                    .call_method(
                        &app,
                        jni_str!("getClassLoader"),
                        jni_sig!("()Ljava/lang/ClassLoader;"),
                        &[],
                    )?
                    .l()?;
                let name = env.new_string("com.nayanui.engine.EngineAssets")?;
                let class = env
                    .call_method(
                        &loader,
                        jni_str!("loadClass"),
                        jni_sig!("(Ljava/lang/String;)Ljava/lang/Class;"),
                        &[JValue::Object(&name)],
                    )?
                    .l()?;
                let class = JClass::cast_local(env, class)?;
                let json = env.new_string(source.to_string())?;
                let bytes = env
                    .call_static_method(
                        class,
                        jni_str!("readImage"),
                        jni_sig!("(Ljava/lang/String;)[B"),
                        &[JValue::Object(&json)],
                    )?
                    .l()?;
                let bytes = JByteArray::cast_local(env, bytes)?;
                env.convert_byte_array(&bytes)
            });
            if env.exception_check() {
                let error = env.exception_occurred();
                env.exception_clear();
                let message = error.and_then(|error| {
                    let message = env
                        .call_method(
                            &error,
                            jni_str!("getMessage"),
                            jni_sig!("()Ljava/lang/String;"),
                            &[],
                        )
                        .ok()?
                        .l()
                        .ok()?;
                    let message = JString::cast_local(env, message).ok()?;
                    message.try_to_string(env).ok()
                });
                return Ok(Err(message.unwrap_or_else(|| "Could not read image".into())));
            }
            Ok(result.map_err(|e| e.to_string()))
        },
    )
    .map_err(|error| error.to_string())?
}

#[cfg(target_os = "ios")]
fn read(source: &Value) -> Result<Vec<u8>, String> {
    use std::ffi::{CStr, c_char, c_void};

    unsafe extern "C" {
        fn nayan_read_component_image(
            json: *const u8,
            size: usize,
            state: *mut c_void,
            completed: unsafe extern "C" fn(*mut c_void, *const u8, usize, *const c_char),
        );
    }
    unsafe extern "C" fn completed(
        state: *mut c_void,
        data: *const u8,
        size: usize,
        error: *const c_char,
    ) {
        // The platform owns the bytes only until this synchronous callback returns.
        let result = if !error.is_null() {
            Err(unsafe { CStr::from_ptr(error) }
                .to_string_lossy()
                .into_owned())
        } else if data.is_null() || size > MAX_BYTES {
            Err("Invalid image bytes".into())
        } else {
            Ok(unsafe { std::slice::from_raw_parts(data, size) }.to_vec())
        };
        unsafe {
            *state.cast::<Result<Vec<u8>, String>>() = result;
        }
    }
    let json = source.to_string();
    let mut result: Result<Vec<u8>, String> = Err("Could not read image".into());
    unsafe {
        nayan_read_component_image(
            json.as_ptr(),
            json.len(),
            (&mut result as *mut Result<Vec<u8>, String>).cast(),
            completed,
        );
    }
    result
}
