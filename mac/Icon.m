// Build-time vector mark. No user-supplied company artwork is bundled.
#import <AppKit/AppKit.h>
static void ink(int c){
    [[NSColor colorWithSRGBRed:(c>>16)/255. green:((c>>8)&255)/255. blue:(c&255)/255. alpha:1] setFill];
}
static void tile(int c,CGFloat x, CGFloat y, CGFloat w, CGFloat h, CGFloat r){
    ink(c);
    [[NSBezierPath bezierPathWithRoundedRect:NSMakeRect(x,y,w,h) xRadius:r yRadius:r] fill];
}
int main(int argc, char **argv){
    @autoreleasepool {
        if(argc!=2)return 1;
        for(int base=16;base<=512;base*=2){
            if(base==64)continue;
            for(int scale=1;scale<=2;scale++){
                int side=base*scale;
                NSBitmapImageRep *image=[[NSBitmapImageRep alloc] initWithBitmapDataPlanes:NULL pixelsWide:side pixelsHigh:side bitsPerSample:8 samplesPerPixel:4 hasAlpha:YES isPlanar:NO colorSpaceName:NSDeviceRGBColorSpace bytesPerRow:0 bitsPerPixel:0];
                [NSGraphicsContext saveGraphicsState];
                [NSGraphicsContext setCurrentContext:[NSGraphicsContext graphicsContextWithBitmapImageRep:image]];
                NSAffineTransform *tr=[NSAffineTransform transform];
                [tr scaleBy:side/128.];[tr concat];
                tile(0x0e3834,9,9,110,110,25);
                tile(0x165348,10,13,108,105,24);
                tile(0xbcebd5,27,33,25,43,4);
                tile(0x70c9ac,77,33,24,53,4);
                tile(0xfff0c6,46,33,36,66,5);
                for(int row=0;row<3;row++)for(int col=0;col<2;col++)tile(0x146152,53+13*col,61+11*row,8,7,1);
                tile(0xe89d45,57,33,14,17,2);
                tile(0x073c34,23,29,82,5,2);
                tile(0xffc55b,86,89,13,13,7);
                [NSGraphicsContext restoreGraphicsState];
                NSString *file=[NSString stringWithFormat:@"%s/icon_%dx%d%@.png",argv[1],base,base,scale==1?@"":@"@2x"];
                if(![[image representationUsingType:NSBitmapImageFileTypePNG properties:@{}] writeToFile:file atomically:YES])return 1;
            }
        }
    }
    return 0;
}
