#import <Foundation/Foundation.h>

@interface Person : NSObject
@property (nonatomic, copy) NSString *name;
- (void)greet;
@end

@implementation Person

- (void)greet {
    if (self.name.length > 0) {
        NSLog(@"Hello, %@", self.name);
    } else {
        NSLog(@"Hello");
    }
}

@end

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSArray *names = @[
            @"Alice",
            @"Bob",
        ];
        // Greet each person.
        for (NSString *name in names) {
            Person *person = [[Person alloc] init];
            person.name = name;
            [person greet];
        }
    }
    return 0;
}
