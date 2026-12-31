#import <Foundation/Foundation.h>

@interface Person : NSObject
@property (nonatomic, copy) NSString *name;
- (void)greet;
@end

@implementation Person

+ (instancetype)personWithName:(NSString *)name
{
    Person *person = [[self alloc] init];
    person.name = name;
    return person;
}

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

// Control statements without braces.
static int sumUntil(int limit) {
    int total = 0;
    for (int i = 0; i < limit; i++)
        if (i > 2)
            total += i;
        else if (i > 1)
            total--;
        else
            total++;
#ifdef DEBUG
    if (total < 0) {
#  ifdef VERBOSE
        total = 0;
#  endif
    }
#endif
    while (total > 9)
        total--;
    if (total > 5)
    {
        total = 5;
    }
    return total;
}

// Statements in several lines.
static int count_down(int limit) {
    switch (limit) {
        case 1:
        case 2: {
            limit += 1;
            break;
        }
        default:
            if (limit > 1 &&
                limit < 9)
                limit -= 1;
            break;
    }
    int sum = limit +
        1;
    return sum;
}
