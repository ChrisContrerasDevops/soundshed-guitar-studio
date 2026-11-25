#include "ScorePdfExport.h"

#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>
#import <CoreGraphics/CoreGraphics.h>

#include <utility>

namespace
{
juce::var response(const char* key, const juce::var& value)
{
    auto* object = new juce::DynamicObject();
    object->setProperty(key, value);
    return juce::var(object);
}

NSString* nativeString(const juce::String& value)
{
    return [[NSString alloc] initWithBytes:value.toRawUTF8()
                                   length:value.getNumBytesAsUTF8()
                                 encoding:NSUTF8StringEncoding];
}
}

// This file is compiled with ARC. The active task retains the asynchronous sheet/navigation delegate.
@interface SoundshedScorePdfTask : NSObject <WKNavigationDelegate>
{
  @public
    juce::Component::SafePointer<juce::Component> owner;
    std::function<void(juce::var)> callback;
}
@property(nonatomic, strong) NSSavePanel* savePanel;
@property(nonatomic, strong) WKWebView* webView;
@property(nonatomic, strong) NSPrintOperation* operation;
@property(nonatomic, strong) NSURL* destination;
@property(nonatomic, strong) NSURL* temporaryPdf;
@property(nonatomic, strong) NSTimer* timer;
@property(nonatomic) CFAbsoluteTime deadline;
@property(nonatomic) BOOL finished;
@property(nonatomic) BOOL startedPrinting;
- (void)start:(NSString*)html name:(NSString*)name window:(NSWindow*)window;
- (void)finish:(juce::var)result;
- (void)cancel;
@end

static SoundshedScorePdfTask* activeTask;

@implementation SoundshedScorePdfTask
- (void)start:(NSString*)html name:(NSString*)name window:(NSWindow*)window
{
    self.deadline = 0; // Choosing a destination has no timeout; closing the editor still cancels.
    __weak SoundshedScorePdfTask* weakSelf = self;
    self.timer = [NSTimer scheduledTimerWithTimeInterval:0.5 repeats:YES block:^(NSTimer*) {
        SoundshedScorePdfTask* task = weakSelf;
        if (task == nil || task.finished)
            return;
        if (task->owner == nullptr)
            [task cancel];
        else if (task.deadline > 0 && CFAbsoluteTimeGetCurrent() > task.deadline)
        {
            const auto error = response("error", "PDF preparation timed out. Please try again.");
            if (task.startedPrinting && task.operation != nil)
            {
                // AppKit may still call its delegate; keep it alive and discard late output.
                auto complete = std::move(task->callback);
                task->owner = nullptr;
                task.deadline = 0;
                if (complete)
                    complete(error);
            }
            else
                [task finish:error];
        }
    }];
    self.savePanel = [NSSavePanel savePanel];
    self.savePanel.title = @"Export score as PDF";
    self.savePanel.nameFieldStringValue = name;
    self.savePanel.allowedFileTypes = @[@"pdf"];
    self.savePanel.canCreateDirectories = YES;
    self.savePanel.extensionHidden = NO;
    [self.savePanel beginSheetModalForWindow:window completionHandler:^(NSModalResponse result) {
        SoundshedScorePdfTask* task = weakSelf;
        if (task == nil || task.finished)
            return;
        if (result != NSModalResponseOK || task.savePanel.URL == nil)
        {
            [task finish:response("cancelled", true)];
            return;
        }
        task.destination = task.savePanel.URL;
        task.savePanel = nil;
        task.deadline = CFAbsoluteTimeGetCurrent() + 30;
        WKWebViewConfiguration* configuration = [WKWebViewConfiguration new];
        configuration.websiteDataStore = [WKWebsiteDataStore nonPersistentDataStore];
        configuration.defaultWebpagePreferences.allowsContentJavaScript = NO;
        task.webView = [[WKWebView alloc] initWithFrame:NSMakeRect(0, 0, 718, 1016)
                                         configuration:configuration];
        task.webView.navigationDelegate = task;
        // Multiple CSP declarations intersect; caller HTML cannot relax this policy.
        NSString* prefix = @"<!doctype html><meta http-equiv='Content-Security-Policy' content=\"default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'\">";
        [task.webView loadHTMLString:[prefix stringByAppendingString:html] baseURL:nil];
    }];
}

- (void)webView:(WKWebView*)webView decidePolicyForNavigationAction:(WKNavigationAction*)action
 decisionHandler:(void (^)(WKNavigationActionPolicy))decisionHandler
{
    const BOOL local = [action.request.URL.absoluteString isEqualToString:@"about:blank"];
    decisionHandler(local ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
    if (!local && !self.finished)
        [self finish:response("error", "PDF content attempted an unsupported navigation.")];
}

- (void)webView:(WKWebView*)webView didFinishNavigation:(WKNavigation*)navigation
{
    if (self.finished || self.startedPrinting)
        return;
    self.startedPrinting = YES;
    NSPrintInfo* info = [[NSPrintInfo sharedPrintInfo] copy];
    info.paperSize = NSMakeSize(595.2756, 841.8898); // A4, points.
    info.orientation = NSPaperOrientationPortrait;
    info.leftMargin = 28.35;
    info.rightMargin = 28.35;
    info.topMargin = 28.35;
    info.bottomMargin = 28.35;
    info.horizontalPagination = NSPrintingPaginationModeFit;
    info.verticalPagination = NSPrintingPaginationModeAutomatic;
    info.horizontallyCentered = NO;
    info.verticallyCentered = NO;
    info.jobDisposition = NSPrintSaveJob;
    self.temporaryPdf = [NSURL fileURLWithPath:[NSTemporaryDirectory()
        stringByAppendingPathComponent:[NSString stringWithFormat:@"soundshed-score-%@.pdf", NSUUID.UUID.UUIDString]]];
    info.dictionary[NSPrintJobSavingURL] = self.temporaryPdf;
    self.operation = [webView printOperationWithPrintInfo:info];
    self.operation.showsPrintPanel = NO;
    self.operation.showsProgressPanel = NO;
    NSView* nativeView = owner.getComponent() != nullptr && owner->getPeer() != nullptr
        ? (__bridge NSView*) owner->getPeer()->getNativeHandle() : nil;
    NSWindow* window = nativeView.window;
    if (window == nil)
    {
        [self cancel];
        return;
    }
    self.deadline = CFAbsoluteTimeGetCurrent() + 60;
    [self.operation runOperationModalForWindow:window delegate:self
        didRunSelector:@selector(printOperationDidRun:success:contextInfo:) contextInfo:nullptr];
}

- (void)printOperationDidRun:(NSPrintOperation*)operation success:(BOOL)success contextInfo:(void*)context
{
    if (self.finished)
        return;
    if (owner == nullptr)
    {
        [self finish:response("cancelled", true)];
        return;
    }
    if (!success)
    {
        [self finish:response("error", "macOS could not create the score PDF.")];
        return;
    }
    CGPDFDocumentRef document = CGPDFDocumentCreateWithURL((__bridge CFURLRef) self.temporaryPdf);
    const bool validPdf = document != nullptr && CGPDFDocumentGetNumberOfPages(document) > 0;
    if (document != nullptr)
        CGPDFDocumentRelease(document);
    if (!validPdf)
    {
        [self finish:response("error", "The exported PDF was empty or unreadable.")];
        return;
    }
    NSError* error = nil;
    NSFileManager* files = NSFileManager.defaultManager;
    BOOL saved = NO;
    if ([self.destination checkResourceIsReachableAndReturnError:nil])
        saved = [files replaceItemAtURL:self.destination withItemAtURL:self.temporaryPdf
                         backupItemName:nil options:0 resultingItemURL:nil error:&error];
    else
        saved = [files moveItemAtURL:self.temporaryPdf toURL:self.destination error:&error];
    if (!saved)
    {
        [self finish:response("error", "The PDF could not be saved to the selected location.")];
        return;
    }
    auto* result = new juce::DynamicObject();
    result->setProperty("ok", true);
    const char* fileName = self.destination.lastPathComponent.UTF8String;
    result->setProperty("fileName", juce::String(fileName != nullptr ? fileName : "score.pdf"));
    [self finish:juce::var(result)];
}

- (void)webView:(WKWebView*)view didFailNavigation:(WKNavigation*)navigation withError:(NSError*)error
{
    [self finish:response("error", "The printable score could not be rendered.")];
}

- (void)webView:(WKWebView*)view didFailProvisionalNavigation:(WKNavigation*)navigation withError:(NSError*)error
{
    [self finish:response("error", "The printable score could not be loaded.")];
}

- (void)webViewWebContentProcessDidTerminate:(WKWebView*)view
{
    [self finish:response("error", "The PDF renderer stopped. Please try again.")];
}

- (void)finish:(juce::var)result
{
    if (self.finished)
        return;
    self.finished = YES;
    [self.timer invalidate];
    self.timer = nil;
    [self.savePanel cancel:nil];
    self.savePanel = nil;
    [self.webView stopLoading];
    self.webView.navigationDelegate = nil;
    self.webView = nil;
    self.operation = nil;
    if (self.temporaryPdf != nil)
        [NSFileManager.defaultManager removeItemAtURL:self.temporaryPdf error:nil];
    self.temporaryPdf = nil;
    auto complete = std::move(callback);
    const bool notify = owner != nullptr;
    if (activeTask == self)
        activeTask = nil;
    if (notify && complete)
        complete(result);
}

- (void)cancel
{
    callback = {};
    owner = nullptr;
    // Keep the asynchronous print delegate alive until AppKit calls it back.
    if (self.startedPrinting && self.operation != nil)
        return;
    [self finish:response("cancelled", true)];
}
@end

namespace soundshed::editor
{
void exportScorePdf(juce::Component& parent, const juce::var& request,
                    std::function<void(juce::var)> complete)
{
    jassert(juce::MessageManager::getInstance()->isThisTheMessageThread());
    if (activeTask != nil)
    {
        complete(response("error", "Another PDF export is already open."));
        return;
    }
    const auto html = request["html"].toString();
    if (!request["html"].isString() || html.isEmpty() || html.getNumBytesAsUTF8() > 16 * 1024 * 1024)
    {
        complete(response("error", "The printable score is empty or too large (16 MiB limit)."));
        return;
    }
    auto name = juce::File::createLegalFileName(request["fileName"].toString()).substring(0, 120);
    if (name.isEmpty())
        name = "Guitar Studio score";
    if (!name.endsWithIgnoreCase(".pdf"))
        name += ".pdf";
    NSView* nativeView = parent.getPeer() != nullptr
        ? (__bridge NSView*) parent.getPeer()->getNativeHandle() : nil;
    if (nativeView.window == nil)
    {
        complete(response("error", "The application window is no longer available."));
        return;
    }
    activeTask = [SoundshedScorePdfTask new];
    activeTask->owner = &parent;
    activeTask->callback = std::move(complete);
    [activeTask start:nativeString(html) name:nativeString(name) window:nativeView.window];
}

void cancelScorePdfExport(juce::Component& parent)
{
    if (activeTask != nil && activeTask->owner.getComponent() == &parent)
        [activeTask cancel];
}
} // namespace soundshed::editor
