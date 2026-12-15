use std::{
    ffi::c_void,
    sync::{OnceLock, mpsc},
    thread,
};

type Work = unsafe extern "C" fn(*mut c_void);

struct Job {
    work: Work,
    context: *mut c_void,
    done: mpsc::SyncSender<()>,
}

// SAFETY: engine_run_native_work requires the caller to provide a thread-safe context
// and waits until the worker has stopped using it.
unsafe impl Send for Job {}

static WORKER: OnceLock<Option<mpsc::Sender<Job>>> = OnceLock::new();

/// Runs one synchronous bridge operation on the engine worker.
///
/// # Safety
/// The callback and everything reachable from its context must be usable on the worker.
/// The callback must not unwind, use a JS runtime, or call back into this dispatcher.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn engine_run_native_work(work: Work, context: *mut c_void) -> u8 {
    let Some(worker) = WORKER.get_or_init(|| {
        let (sender, receiver) = mpsc::channel::<Job>();
        thread::Builder::new()
            .name("nayan-native-work".into())
            .spawn(move || {
                while let Ok(job) = receiver.recv() {
                    // SAFETY: the submitting caller waits for completion and owns the context.
                    let run = || unsafe { (job.work)(job.context) };
                    #[cfg(target_os = "ios")]
                    objc2::rc::autoreleasepool(|_| run());
                    #[cfg(not(target_os = "ios"))]
                    run();
                    let _ = job.done.send(());
                }
            })
            .ok()
            .map(|_| sender)
    }) else {
        return 0;
    };
    let (done, completion) = mpsc::sync_channel(0);
    u8::from(worker.send(Job { work, context, done }).is_ok() && completion.recv().is_ok())
}

#[cfg(test)]
mod tests {
    use super::*;

    unsafe extern "C" fn record_thread(context: *mut c_void) {
        unsafe { *context.cast::<Option<thread::ThreadId>>() = Some(thread::current().id()) };
    }

    fn run() -> thread::ThreadId {
        let mut observed: Option<thread::ThreadId> = None;
        assert_eq!(unsafe { engine_run_native_work(record_thread, (&raw mut observed).cast()) }, 1);
        observed.expect("result is available before the synchronous call returns")
    }

    #[test]
    fn concurrent_callers_share_a_worker_and_receive_results_synchronously() {
        let caller = thread::current().id();
        let other = thread::spawn(|| {
            let worker = run();
            assert_ne!(worker, thread::current().id());
            worker
        });
        let worker = run();
        assert_ne!(worker, caller);
        assert_eq!(worker, other.join().unwrap());
    }
}
