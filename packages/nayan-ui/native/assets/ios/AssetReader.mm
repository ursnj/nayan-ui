#include "assets/cpp/AssetReader.h"
#import <Foundation/Foundation.h>

namespace nayan {
void readAsset(std::string uri, AssetCompletion completed) {
  dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
    @autoreleasepool {
      try {
        @try {
          NSString *value = [[NSString alloc] initWithBytes:uri.data() length:uri.size() encoding:NSUTF8StringEncoding];
          if (value == nil) { completed({}, "Invalid asset URI"); return; }
          NSURL *url = [value hasPrefix:@"/"] ? [NSURL fileURLWithPath:value] : [NSURL URLWithString:value];
          if (url.scheme == nil) url = [NSBundle.mainBundle URLForResource:value withExtension:nil];
          if (!url.isFileURL) { completed({}, "Asset must resolve to a bundled resource or file URL"); return; }
          NSError *error = nil;
          NSFileHandle *file = [NSFileHandle fileHandleForReadingFromURL:url error:&error];
          if (file == nil) { completed({}, error.localizedDescription.UTF8String ?: "Could not open asset"); return; }
          // Check before allocating: mapping then copying an arbitrarily large file is unsafe.
          constexpr size_t limit = 128 * 1024 * 1024;
          NSData *data = nil;
          @try { data = [file readDataUpToLength:limit + 1 error:&error]; }
          @finally { [file closeFile]; }
          if (data == nil) { completed({}, error.localizedDescription.UTF8String ?: "Could not read asset"); return; }
          if (data.length > limit) { completed({}, "Asset exceeds the 128 MiB limit"); return; }
          std::vector<uint8_t> bytes(data.length);
          if (data.length) memcpy(bytes.data(), data.bytes, data.length);
          completed(std::move(bytes), {});
        } @catch (NSException *) { completed({}, "Could not read asset"); }
      } catch (...) { completed({}, "Could not allocate asset bytes"); }
    }
  });
}
} // namespace nayan

namespace {
constexpr NSUInteger MaxImageBytes = 32 * 1024 * 1024;

NSData *readImageFile(NSURL *url, NSError **error) {
  NSFileHandle *file = [NSFileHandle fileHandleForReadingFromURL:url error:error];
  if (file == nil) return nil;
  @try { return [file readDataUpToLength:MaxImageBytes + 1 error:error]; }
  @finally { [file closeFile]; }
}
}

// Rust calls this on an image worker. The download uses a temporary file and only the bounded
// encoded image is copied back. No JS callback or main-thread work is required.
extern "C" void nayan_read_component_image(const uint8_t *json, size_t size, void *state,
    void (*completed)(void *, const uint8_t *, size_t, const char *)) {
  @autoreleasepool {
    @try {
      NSData *descriptor = [NSData dataWithBytes:json length:size];
      NSDictionary *source = [NSJSONSerialization JSONObjectWithData:descriptor options:0 error:nullptr];
      NSString *uri = source[@"uri"];
      NSURL *url = [uri hasPrefix:@"/"] ? [NSURL fileURLWithPath:uri] : [NSURL URLWithString:uri];
      if (url.scheme == nil) url = [NSBundle.mainBundle URLForResource:uri withExtension:nil];
      if (url == nil) { completed(state, nullptr, 0, "Invalid image URI"); return; }
      __block NSData *bytes = nil;
      __block NSString *failure = nil;
      if (url.isFileURL) {
        NSError *error = nil;
        bytes = readImageFile(url, &error);
        failure = error.localizedDescription;
      } else if ([@[@"http", @"https"] containsObject:url.scheme.lowercaseString]) {
        static NSURLSession *session;
        static dispatch_once_t once;
        dispatch_once(&once, ^{
          NSURLSessionConfiguration *configuration = NSURLSessionConfiguration.ephemeralSessionConfiguration;
          configuration.timeoutIntervalForRequest = 10;
          configuration.timeoutIntervalForResource = 20;
          configuration.URLCache = nil;
          session = [NSURLSession sessionWithConfiguration:configuration];
        });
        NSMutableURLRequest *request = [NSMutableURLRequest requestWithURL:url];
        NSDictionary *headers = source[@"headers"];
        if ([headers isKindOfClass:NSDictionary.class]) {
          for (NSString *key in headers) {
            if ([headers[key] isKindOfClass:NSString.class]) [request setValue:headers[key] forHTTPHeaderField:key];
          }
        }
        dispatch_semaphore_t done = dispatch_semaphore_create(0);
        [[session downloadTaskWithRequest:request completionHandler:^(NSURL *file, NSURLResponse *response, NSError *error) {
          @try {
            NSInteger status = [(NSHTTPURLResponse *)response statusCode];
            if (error != nil) failure = error.localizedDescription;
            else if (status < 200 || status >= 300) failure = [NSString stringWithFormat:@"Image request failed (HTTP %ld)", (long)status];
            else {
              NSError *readError = nil;
              bytes = readImageFile(file, &readError);
              failure = readError.localizedDescription;
            }
          } @catch (NSException *) { failure = @"Could not read image"; }
          @finally { dispatch_semaphore_signal(done); }
        }] resume];
        dispatch_semaphore_wait(done, DISPATCH_TIME_FOREVER);
      } else {
        failure = @"Unsupported image URI scheme";
      }
      if (bytes.length > MaxImageBytes) failure = @"Image file exceeds 32 MiB";
      else if (bytes == nil && failure == nil) failure = @"Could not read image";
      completed(state, static_cast<const uint8_t *>(bytes.bytes), bytes.length, failure.UTF8String);
    } @catch (NSException *) { completed(state, nullptr, 0, "Could not read image"); }
  }
}
