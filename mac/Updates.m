#import <Cocoa/Cocoa.h>
#import <Sparkle/Sparkle.h>

static NSString *AVText(NSString *zh, NSString *en) {
    return [NSLocale.preferredLanguages.firstObject hasPrefix:@"zh"] ? zh : en;
}

// Sparkle performs signature checks, extraction, replacement and relaunch.
// Only native menu actions and the local calendar can start an update check.
@interface AVUpdates : NSObject <SPUUserDriver>
@property(nonatomic,strong) SPUUpdater *engine;
@property(nonatomic,strong) NSMenuItem *daily;
@property(nonatomic,strong) NSMenuItem *check;
@property(nonatomic,weak) NSWindow *window;
@property(nonatomic) BOOL approved;
@property(nonatomic) BOOL manual;
@property(nonatomic) BOOL started;
@end

@implementation AVUpdates
- (void)installMenu:(NSMenu *)menu {
    self.check = [menu addItemWithTitle:AVText(@"检查更新…", @"Check for Updates…") action:@selector(checkNow:) keyEquivalent:@""];
    self.check.target = self;
    self.daily = [menu addItemWithTitle:AVText(@"每天自动检查更新", @"Check Automatically Each Day") action:@selector(toggle:) keyEquivalent:@""];
    self.daily.target = self;
    self.daily.state = [NSUserDefaults.standardUserDefaults boolForKey:@"AVDisableDaily"] ? NSControlStateValueOff : NSControlStateValueOn;
    [menu addItem:NSMenuItem.separatorItem];
}
- (void)start:(NSWindow *)window {
    self.window = window;
    NSBundle *app = NSBundle.mainBundle;
    self.engine = [[SPUUpdater alloc] initWithHostBundle:app applicationBundle:app userDriver:self delegate:nil];
    self.started = [self.engine startUpdater:NULL];
    [self checkToday];
    [NSNotificationCenter.defaultCenter addObserver:self selector:@selector(dayChanged:) name:NSCalendarDayChangedNotification object:nil];
    [NSWorkspace.sharedWorkspace.notificationCenter addObserver:self selector:@selector(dayChanged:) name:NSWorkspaceDidWakeNotification object:nil];
}
- (void)dayChanged:(NSNotification *)note {
    dispatch_async(dispatch_get_main_queue(), ^{ [self checkToday]; });
}
- (void)checkToday {
    if (!self.started || self.daily.state != NSControlStateValueOn || self.engine.sessionInProgress) return;
    NSUserDefaults *prefs = NSUserDefaults.standardUserDefaults;
    NSDate *last = [prefs objectForKey:@"AVLastDaily"];
    if ([last isKindOfClass:NSDate.class] && [NSCalendar.currentCalendar isDateInToday:last]) return;
    [prefs setObject:NSDate.date forKey:@"AVLastDaily"];
    [self.engine checkForUpdatesInBackground];
}
- (void)toggle:(id)sender {
    BOOL off = self.daily.state == NSControlStateValueOn;
    self.daily.state = off ? NSControlStateValueOff : NSControlStateValueOn;
    [NSUserDefaults.standardUserDefaults setBool:off forKey:@"AVDisableDaily"];
    if (!off) [self checkToday];
}
- (void)notice:(NSString *)message {
    NSAlert *alert = [NSAlert new];
    alert.messageText = @"AgentVille";
    alert.informativeText = message;
    [alert runModal];
}
- (void)checkNow:(id)sender {
    if (!self.started) {
        [self notice:AVText(@"无法启动更新，请确认应用已放入“应用程序”。", @"Move AgentVille to Applications and reopen it.")];
    } else if (self.engine.canCheckForUpdates) {
        self.manual = YES;
        [self.engine checkForUpdates];
    } else {
        [self notice:AVText(@"正在检查或安装更新。", @"An update check or installation is in progress.")];
    }
}
- (void)status:(NSString *)text {
    self.check.title = text ?: AVText(@"检查更新…", @"Check for Updates…");
    self.window.subtitle = text ?: @"";
}
- (void)showUpdatePermissionRequest:(SPUUpdatePermissionRequest *)request reply:(void (^)(SUUpdatePermissionResponse *))reply {
    reply([[SUUpdatePermissionResponse alloc] initWithAutomaticUpdateChecks:NO sendSystemProfile:NO]);
}
- (void)showUserInitiatedUpdateCheckWithCancellation:(void (^)(void))cancel {
    self.manual = YES;
    [self status:AVText(@"正在检查更新…", @"Checking for updates…")];
}
- (void)showUpdateFoundWithAppcastItem:(SUAppcastItem *)item state:(SPUUserUpdateState *)state reply:(void (^)(SPUUserUpdateChoice))reply {
    [self status:nil];
    if (item.informationOnlyUpdate || self.window.attachedSheet) {
        reply(SPUUserUpdateChoiceDismiss);
        return;
    }
    NSAlert *prompt = [NSAlert new];
    prompt.messageText = [@"AgentVille " stringByAppendingString:item.displayVersionString];
    prompt.informativeText = [NSString stringWithFormat:@"%@\n\n%@", item.itemDescription ?: @"",
        AVText(@"升级会自动重新打开应用。请先保存未提交的设置。", @"The app will reopen automatically. Save any unfinished edits first.")];
    [prompt addButtonWithTitle:AVText(@"升级并重启", @"Update and Restart")];
    [prompt addButtonWithTitle:AVText(@"稍后", @"Later")].keyEquivalent = @"\033";
    self.approved = [prompt runModal] == NSAlertFirstButtonReturn;
    reply(self.approved ? SPUUserUpdateChoiceInstall : SPUUserUpdateChoiceDismiss);
}
- (void)showUpdateReleaseNotesWithDownloadData:(SPUDownloadData *)data {}
- (void)showUpdateReleaseNotesFailedToDownloadWithError:(NSError *)error {}
- (void)showUpdateNotFoundWithError:(NSError *)error acknowledgement:(void (^)(void))done {
    [self status:nil];
    if (self.manual) [self notice:[NSString stringWithFormat:AVText(@"当前版本 %@，暂无可用更新。", @"No updates available for version %@."), NSBundle.mainBundle.infoDictionary[@"CFBundleShortVersionString"]]];
    done();
}
- (void)showUpdaterError:(NSError *)error acknowledgement:(void (^)(void))done {
    [self status:nil];
    if (self.manual || self.approved) [self notice:AVText(@"更新未完成。请检查网络或应用所在位置，稍后重试。", @"Update failed. Check your connection and the app location, then try again.")];
    done();
}
- (void)showDownloadInitiatedWithCancellation:(void (^)(void))cancel {
    [self status:AVText(@"正在下载更新…", @"Downloading update…")];
}
- (void)showDownloadDidReceiveExpectedContentLength:(uint64_t)length {}
- (void)showDownloadDidReceiveDataOfLength:(uint64_t)length {}
- (void)showDownloadDidStartExtractingUpdate { [self status:AVText(@"正在准备更新…", @"Preparing update…")]; }
- (void)showExtractionReceivedProgress:(double)progress {}
- (void)showReadyToInstallAndRelaunch:(void (^)(SPUUserUpdateChoice))reply {
    reply(self.approved ? SPUUserUpdateChoiceInstall : SPUUserUpdateChoiceSkip);
}
- (void)showInstallingUpdateWithApplicationTerminated:(BOOL)terminated retryTerminatingApplication:(void (^)(void))retry {
    [self status:AVText(@"正在重新启动…", @"Restarting…")];
}
- (void)showUpdateInstalledAndRelaunched:(BOOL)reopened acknowledgement:(void (^)(void))done { done(); }
- (void)dismissUpdateInstallation {
    self.approved = NO;
    self.manual = NO;
    [self status:nil];
}
@end
