//
//  DynamicSoundModule.m
//  RingToneAlarm
//
//  Custom notification module for scheduling alarms with dynamic sounds
//

#import "DynamicSoundModule.h"
#import <UserNotifications/UserNotifications.h>

@implementation DynamicSoundModule

RCT_EXPORT_MODULE();

RCT_EXPORT_METHOD(scheduleNotification:(NSString *)title
                  body:(NSString *)body
                  soundFilename:(NSString *)soundFilename
                  delaySeconds:(double)delaySeconds
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  UNUserNotificationCenter *center = [UNUserNotificationCenter currentNotificationCenter];
  
  // Request authorization if needed
  [center requestAuthorizationWithOptions:(UNAuthorizationOptionAlert | UNAuthorizationOptionSound | UNAuthorizationOptionBadge)
                        completionHandler:^(BOOL granted, NSError * _Nullable error) {
    if (!granted || error) {
      reject(@"permission_denied", @"Notification permission not granted", error);
      return;
    }
    
    // Create notification content
    UNMutableNotificationContent *content = [[UNMutableNotificationContent alloc] init];
    content.title = title;
    content.body = body;
    content.sound = [UNNotificationSound soundNamed:soundFilename];
    content.categoryIdentifier = @"ALARM_CATEGORY";
    content.userInfo = @{@"isAlarm": @YES};
    
    // Create trigger with delay
    UNTimeIntervalNotificationTrigger *trigger = [UNTimeIntervalNotificationTrigger
                                                   triggerWithTimeInterval:delaySeconds
                                                   repeats:NO];
    
    // Create request with unique identifier
    NSString *identifier = [NSString stringWithFormat:@"alarm_%f", [[NSDate date] timeIntervalSince1970]];
    UNNotificationRequest *request = [UNNotificationRequest requestWithIdentifier:identifier
                                                                          content:content
                                                                          trigger:trigger];
    
    // Schedule notification
    [center addNotificationRequest:request withCompletionHandler:^(NSError * _Nullable error) {
      if (error) {
        reject(@"schedule_failed", @"Failed to schedule notification", error);
      } else {
        NSLog(@"✓ iOS: Scheduled native notification with sound: %@", soundFilename);
        resolve(identifier);
      }
    }];
  }];
}

// Run on main queue
- (dispatch_queue_t)methodQueue
{
  return dispatch_get_main_queue();
}

// Support synchronous calls if needed
+ (BOOL)requiresMainQueueSetup
{
  return YES;
}

@end

