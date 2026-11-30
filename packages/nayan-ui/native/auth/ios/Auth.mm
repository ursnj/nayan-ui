#include "Auth.h"
#import <AuthenticationServices/AuthenticationServices.h>
#import <GoogleSignIn/GoogleSignIn.h>
#import <React/RCTUtils.h>

namespace {
void complete(const nayan::AppCompletion &completion, NSDictionary *result) {
  NSData *data = [NSJSONSerialization dataWithJSONObject:result options:0 error:nil];
  if (data) completion(std::string(static_cast<const char *>(data.bytes), data.length), {});
  else completion({}, "Could not encode the sign-in result.");
}

NSDictionary *failure(NSString *code, NSString *message) {
  return @{@"code": code, @"message": message};
}
} // namespace

@interface EngineAuthCoordinator : NSObject <ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding>
- (void)request:(NSDictionary *)command completion:(nayan::AppCompletion)completion;
- (void)cancel:(NSString *)owner;
@end

@implementation EngineAuthCoordinator {
  nayan::AppCompletion _completion;
  NSString *_owner;
  BOOL _googlePending;
  ASAuthorizationController *_appleController;
  ASPresentationAnchor _anchor;
}

- (void)finish:(NSDictionary *)result {
  auto completion = std::move(_completion);
  _completion = {};
  _owner = nil;
  _appleController.delegate = nil;
  _appleController.presentationContextProvider = nil;
  _appleController = nil;
  _anchor = nil;
  if (completion) complete(completion, result);
}

- (void)cancel:(NSString *)owner {
  if (!_completion || ![_owner isEqualToString:owner]) return;
  ASAuthorizationController *apple = _appleController;
  [self finish:@{@"status": @"cancelled"}];
  // Google has no programmatic dismissal. Keep its presentation occupied until the SDK responds.
  if (@available(iOS 16.0, *)) [apple cancel];
}

- (void)request:(NSDictionary *)command completion:(nayan::AppCompletion)completion {
  if (_completion || _googlePending) {
    complete(completion, failure(@"ERR_SIGN_IN_IN_PROGRESS", @"A sign-in request is already in progress."));
    return;
  }
  UIViewController *presenter = RCTPresentedViewController();
  if (!presenter.viewIfLoaded.window || UIApplication.sharedApplication.applicationState != UIApplicationStateActive) {
    complete(completion, failure(@"ERR_SIGN_IN_ACTIVITY", @"Sign-in requires a foreground iOS window."));
    return;
  }

  _completion = std::move(completion);
  _owner = [command[@"owner"] copy];
  if ([command[@"action"] isEqual:@"auth.google"]) {
    [self signInWithGoogle:command[@"options"] presenter:presenter];
  } else {
    [self signInWithApple:command[@"options"] anchor:presenter.view.window];
  }
}

- (void)signInWithGoogle:(NSDictionary *)options presenter:(UIViewController *)presenter {
  NSString *iosClientId = options[@"iosClientId"] ?: [NSBundle.mainBundle objectForInfoDictionaryKey:@"GIDClientID"];
  if (![iosClientId isKindOfClass:NSString.class] || !iosClientId.length) {
    [self finish:failure(@"ERR_GOOGLE_CLIENT_ID", @"Google sign-in requires web and iOS client IDs.")];
    return;
  }

  _googlePending = YES;
  @try {
    GIDSignIn *google = GIDSignIn.sharedInstance;
    google.configuration = [[GIDConfiguration alloc] initWithClientID:iosClientId serverClientID:options[@"webClientId"]];
    [google signInWithPresentingViewController:presenter completion:^(GIDSignInResult *result, NSError *error) {
      self->_googlePending = NO;
      if ([error.domain isEqualToString:kGIDSignInErrorDomain] && error.code == kGIDSignInErrorCodeCanceled) {
        [self finish:@{@"status": @"cancelled"}];
      } else if (error) {
        [self finish:failure(@"ERR_GOOGLE_SIGN_IN", @"Google sign-in failed. Please try again.")];
      } else if (!result.user.idToken.tokenString.length) {
        [self finish:failure(@"ERR_GOOGLE_ID_TOKEN", @"Google did not return an identity token.")];
      } else {
        [self finish:@{@"status": @"success", @"idToken": result.user.idToken.tokenString}];
      }
    }];
  } @catch (NSException *exception) {
    _googlePending = NO;
    [self finish:failure(@"ERR_GOOGLE_CONFIGURATION", @"Check the Google iOS client ID and callback URL scheme.")];
  }
}

- (void)signInWithApple:(NSDictionary *)options anchor:(ASPresentationAnchor)anchor {
  @try {
    ASAuthorizationAppleIDRequest *request = [[ASAuthorizationAppleIDProvider new] createRequest];
    request.nonce = options[@"nonce"];
    request.requestedScopes = @[ASAuthorizationScopeFullName, ASAuthorizationScopeEmail];
    _anchor = anchor;
    _appleController = [[ASAuthorizationController alloc] initWithAuthorizationRequests:@[request]];
    _appleController.delegate = self;
    _appleController.presentationContextProvider = self;
    [_appleController performRequests];
  } @catch (NSException *exception) {
    [self finish:failure(@"ERR_APPLE_SIGN_IN", @"Apple sign-in could not open.")];
  }
}

- (ASPresentationAnchor)presentationAnchorForAuthorizationController:(ASAuthorizationController *)controller {
  return _anchor;
}

- (void)authorizationController:(ASAuthorizationController *)controller
  didCompleteWithAuthorization:(ASAuthorization *)authorization {
  if (controller != _appleController) return;
  ASAuthorizationAppleIDCredential *credential = (ASAuthorizationAppleIDCredential *)authorization.credential;
  NSData *data = [credential isKindOfClass:ASAuthorizationAppleIDCredential.class] ? credential.identityToken : nil;
  NSString *identityToken = data ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding] : nil;
  if (!identityToken.length) {
    [self finish:failure(@"ERR_APPLE_IDENTITY_TOKEN", @"Apple did not return an identity token.")];
    return;
  }
  NSMutableDictionary *result = [@{@"status": @"success", @"identityToken": identityToken} mutableCopy];
  if (credential.fullName.givenName.length) result[@"givenName"] = credential.fullName.givenName;
  if (credential.fullName.familyName.length) result[@"familyName"] = credential.fullName.familyName;
  [self finish:result];
}

- (void)authorizationController:(ASAuthorizationController *)controller didCompleteWithError:(NSError *)error {
  if (controller != _appleController) return;
  if ([error.domain isEqualToString:ASAuthorizationErrorDomain] && error.code == ASAuthorizationErrorCanceled) {
    [self finish:@{@"status": @"cancelled"}];
  } else {
    [self finish:failure(@"ERR_APPLE_SIGN_IN", @"Apple sign-in failed. Please try again.")];
  }
}

@end

namespace nayan {
namespace {
EngineAuthCoordinator *coordinator;
}

void requestNativeAuth(NSDictionary *command, AppCompletion completed) {
  if (!coordinator) coordinator = [EngineAuthCoordinator new];
  [coordinator request:command completion:std::move(completed)];
}

void cancelNativeAuth(NSString *owner) {
  [coordinator cancel:owner];
}
} // namespace nayan
