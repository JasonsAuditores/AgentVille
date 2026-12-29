#import "Updates.m"
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>

@interface AgentVille : NSObject <NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply>
@property(nonatomic,strong) AVUpdates *updates;
@property(nonatomic,strong) NSWindow *window;
@property(nonatomic,strong) WKWebView *browser;
@property(nonatomic,strong) NSTask *server;
@property(nonatomic,strong) NSFileHandle *writer;
@property(nonatomic,strong) NSURL *origin;
@property(nonatomic) BOOL closing;
@property(nonatomic) BOOL failed;
@property(nonatomic) BOOL choosing;
@end

@implementation AgentVille
- (NSTask *)service:(NSArray<NSString *> *)arguments {
    NSTask *task = [NSTask new];
    task.executableURL = [NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"Runtime/AgentVilleService"];
    task.arguments = arguments;
    task.standardInput = NSFileHandle.fileHandleWithNullDevice;
    task.standardOutput = NSFileHandle.fileHandleWithNullDevice;
    task.standardError = NSFileHandle.fileHandleWithNullDevice;
    return task;
}

- (BOOL)allows:(NSURL *)url {
    return !self.closing && !self.failed && self.origin && self.server.running &&
        [url.scheme isEqual:@"http"] && [url.host isEqual:@"127.0.0.1"] &&
        [url.port isEqual:self.origin.port] && !url.user && !url.password &&
        ([url.path isEqual:@"/"] || [url.path isEqual:@"/setup"]);
}

- (BOOL)setup:(WKFrameInfo *)frame {
    return frame.mainFrame && frame.webView == self.browser &&
        [self allows:frame.request.URL] && [frame.request.URL.path isEqual:@"/setup"] &&
        [self allows:self.browser.URL] && [self.browser.URL.path isEqual:@"/setup"];
}

- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action
 decisionHandler:(void (^)(WKNavigationActionPolicy))decide {
    BOOL ok = action.targetFrame.mainFrame && [self allows:action.request.URL];
    decide(ok ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}

- (void)webView:(WKWebView *)view runJavaScriptAlertPanelWithMessage:(NSString *)message
 initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(void))finish {
    if (![self setup:frame] || self.choosing) { finish(); return; }
    NSAlert *alert = [NSAlert new];
    alert.messageText = @"AgentVille";
    alert.informativeText = message;
    [alert beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse answer) { finish(); }];
}

- (void)webView:(WKWebView *)view runOpenPanelWithParameters:(WKOpenPanelParameters *)parameters
 initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(NSArray<NSURL *> *))finish {
    if (![self setup:frame] || self.choosing) { finish(nil); return; }
    self.choosing = YES;
    NSOpenPanel *panel = NSOpenPanel.openPanel;
    panel.allowedContentTypes = @[UTTypePNG, UTTypeJPEG];
    panel.allowsMultipleSelection = NO;
    panel.canChooseDirectories = NO;
    [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse answer) {
        self.choosing = NO;
        finish(answer == NSModalResponseOK && [self setup:frame] ? panel.URLs : nil);
    }];
}

- (void)userContentController:(WKUserContentController *)controller
 didReceiveScriptMessage:(WKScriptMessage *)message replyHandler:(void (^)(id, NSString *))reply {
    if (![message.name isEqual:@"codexProject"] || ![self setup:message.frameInfo] ||
        ![message.body isKindOfClass:NSDictionary.class] || self.choosing) {
        reply(nil, @"Project selection unavailable"); return;
    }
    NSString *action = message.body[@"action"], *language = message.body[@"language"];
    if (![@[@"install", @"uninstall"] containsObject:action] ||
        ![@[@"zh", @"en"] containsObject:language]) {
        reply(nil, @"Invalid operation"); return;
    }
    BOOL install = [action isEqual:@"install"], en = [language isEqual:@"en"];
    NSOpenPanel *panel = NSOpenPanel.openPanel;
    panel.canChooseFiles = NO;
    panel.canChooseDirectories = YES;
    panel.canCreateDirectories = NO;
    panel.allowsMultipleSelection = NO;
    panel.resolvesAliases = NO;
    panel.message = install ?
        (en ? @"Choose a Codex project. Allow AgentVille to create or edit AGENTS.md here and add local reporting instructions, using a local shortcut. Existing instructions will be kept."
            : @"选择 Codex 项目。允许在该目录创建或修改 AGENTS.md，加入本机汇报约定和本机快捷方式。保留已有说明。") :
        (en ? @"Choose a Codex project. Allow removal of the AgentVille section from AGENTS.md. An otherwise empty file created by AgentVille will be removed."
            : @"选择 Codex 项目。允许从 AGENTS.md 移除 AgentVille 约定。如果文件由 AgentVille 创建且没有其他内容，将一并移除。");
    panel.prompt = install ? (en ? @"Allow installation" : @"同意安装") : (en ? @"Allow removal" : @"同意移除");
    self.choosing = YES;
    [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse answer) {
        if (answer != NSModalResponseOK || ![self setup:message.frameInfo] || !panel.URL.fileURL) {
            self.choosing = NO;
            reply(@NO, nil);
            return;
        }
        NSTask *command = [self service:@[@"bridge", @"codex", action, @"--project", panel.URL.path, @"--lang", language]];
        dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
            BOOL ran = [command launchAndReturnError:nil];
            if (ran) [command waitUntilExit];
            dispatch_async(dispatch_get_main_queue(), ^{
                self.choosing = NO;
                if (ran && command.terminationStatus == 0) reply(@YES, nil);
                else reply(nil, en ? @"Check the project permissions and AGENTS.md." : @"请检查项目权限及 AGENTS.md。");
            });
        });
    }];
}

- (void)menus {
    NSMenu *bar = [NSMenu new];
    NSMenu *app = [[NSMenu alloc] initWithTitle:@"AgentVille"];
    self.updates = [AVUpdates new];
    [self.updates installMenu:app];
    [app addItemWithTitle:@"Quit AgentVille" action:@selector(terminate:) keyEquivalent:@"q"];
    NSMenu *edit = [[NSMenu alloc] initWithTitle:@"Edit"];
    [edit addItemWithTitle:@"Undo" action:@selector(undo:) keyEquivalent:@"z"];
    [edit addItemWithTitle:@"Cut" action:@selector(cut:) keyEquivalent:@"x"];
    [edit addItemWithTitle:@"Copy" action:@selector(copy:) keyEquivalent:@"c"];
    [edit addItemWithTitle:@"Paste" action:@selector(paste:) keyEquivalent:@"v"];
    [edit addItemWithTitle:@"Select All" action:@selector(selectAll:) keyEquivalent:@"a"];
    NSMenu *view = [[NSMenu alloc] initWithTitle:@"View"];
    [view addItemWithTitle:@"Reload" action:@selector(refresh:) keyEquivalent:@"r"].target = self;
    [view addItemWithTitle:@"Close" action:@selector(performClose:) keyEquivalent:@"w"];
    for (NSMenu *menu in @[app, edit, view]) {
        NSMenuItem *item = [NSMenuItem new];
        [bar addItem:item];
        item.submenu = menu;
    }
    NSApp.mainMenu = bar;
}

- (void)refresh:(id)sender { if ([self allows:self.browser.URL]) [self.browser reload]; }

- (void)observeValueForKeyPath:(NSString *)path ofObject:(id)object
 change:(NSDictionary<NSKeyValueChangeKey,id> *)changes context:(void *)context {
    if (object == self.browser && [path isEqual:@"title"]) {
        self.window.title = self.browser.title.length ? self.browser.title : @"AgentVille";
    } else {
        [super observeValueForKeyPath:path ofObject:object change:changes context:context];
    }
}

- (void)serviceFailed {
    if (self.closing || self.failed) return;
    self.failed = YES;
    self.browser.hidden = YES;
    NSAlert *alert = [NSAlert new];
    alert.messageText = @"AgentVille";
    alert.informativeText = @"本机服务未启动。请确认没有其他版本正在运行，且端口 18765 未被占用。\nLocal service unavailable. Close other copies and check that port 18765 is free.";
    [alert beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse answer) {
        [NSApp terminate:nil];
    }];
}

- (void)startServer {
    NSPipe *input = [NSPipe pipe], *output = [NSPipe pipe];
    self.server = [self service:@[@"--desktop", @"--port", @"18765"]];
    self.server.standardInput = input;
    self.server.standardOutput = output;
    self.writer = input.fileHandleForWriting;
    __weak AgentVille *weak = self;
    self.server.terminationHandler = ^(NSTask *task) {
        dispatch_async(dispatch_get_main_queue(), ^{ [weak serviceFailed]; });
    };
    if (![self.server launchAndReturnError:nil]) { [self serviceFailed]; return; }
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
        NSMutableData *line = [NSMutableData data];
        while (line.length < 80) {
            NSData *part = [output.fileHandleForReading readDataOfLength:1];
            if (!part.length) { [line setLength:0]; break; }
            if (((const char *)part.bytes)[0] == '\n') break;
            [line appendData:part];
        }
        NSString *first = [[NSString alloc] initWithData:line encoding:NSUTF8StringEncoding];
        NSURL *url = [NSURL URLWithString:first ?: @""];
        dispatch_async(dispatch_get_main_queue(), ^{
            if (self.closing || self.failed) return;
            if (![first isEqual:@"http://127.0.0.1:18765/"] || !self.server.running) {
                [self serviceFailed]; return;
            }
            self.origin = url;
            [self.updates start:self.window];
            [self.browser loadRequest:[NSURLRequest requestWithURL:url]];
        });
    });
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 20*NSEC_PER_SEC), dispatch_get_main_queue(), ^{
        if (!self.origin) [self serviceFailed];
    });
}

- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    [self menus];
    NSRect area = NSScreen.mainScreen.visibleFrame;
    NSRect frame = NSMakeRect(0, 0, MIN(1440,area.size.width*.92), MIN(920,area.size.height*.9));
    NSWindowStyleMask style = NSWindowStyleMaskTitled | NSWindowStyleMaskClosable |
                              NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable;
    self.window = [[NSWindow alloc] initWithContentRect:frame styleMask:style backing:NSBackingStoreBuffered defer:NO];
    self.window.title = @"AgentVille";
    self.window.releasedWhenClosed = NO;
    self.window.minSize = NSMakeSize(880, 630);
    self.window.restorable = NO;
    [self.window center];
    [self.window setFrameAutosaveName:@"AgentVilleWindow"];
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    config.websiteDataStore = WKWebsiteDataStore.defaultDataStore;
    [config.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"codexProject"];
    self.browser = [[WKWebView alloc] initWithFrame:self.window.contentView.bounds configuration:config];
    self.browser.navigationDelegate = self;
    self.browser.UIDelegate = self;
    self.browser.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
    [self.browser addObserver:self forKeyPath:@"title" options:0 context:NULL];
    [self.window.contentView addSubview:self.browser];
    [self.window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
    [self startServer];
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender { return YES; }

- (void)applicationWillTerminate:(NSNotification *)notification {
    self.closing = YES;
    [self.browser removeObserver:self forKeyPath:@"title"];
    [self.browser.configuration.userContentController removeScriptMessageHandlerForName:@"codexProject" contentWorld:WKContentWorld.pageWorld];
    [self.browser stopLoading];
    [self.writer closeFile];
    for (int i=0; i<50 && self.server.running; ++i) [NSThread sleepForTimeInterval:.02];
    if (self.server.running) [self.server terminate];
}
@end

int main(void) {
    @autoreleasepool {
        NSApplication *application = NSApplication.sharedApplication;
        __attribute__((objc_precise_lifetime)) AgentVille *delegate = [AgentVille new];
        application.delegate = delegate;
        [application setActivationPolicy:NSApplicationActivationPolicyRegular];
        [application run];
        (void)delegate;
    }
    return 0;
}
