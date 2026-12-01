#pragma once
#include "AppServices.h"
#import <Foundation/Foundation.h>

namespace nayan {
void requestNativeAuth(NSDictionary *command, AppCompletion completed);
void cancelNativeAuth(NSString *owner);
}
