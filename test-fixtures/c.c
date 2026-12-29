#include <stdio.h>
#include <stdlib.h>

#define CAPACITY 16

typedef struct {
    int items[CAPACITY];
    int size;
} Stack;

static const int PRIMES[] = {
    2,
    3,
    5,
};

/* Return 0 when the stack is full. */
static int push(Stack *stack, int item) {
    if (stack->size == CAPACITY) {
        return 0;
    }
    stack->items[stack->size++] = item;
    return 1;
}

int main(void) {
    Stack stack = {
        .size = 0,
    };
    for (int i = 0; i < 3; ++i) {
        if (!push(&stack, PRIMES[i])) {
            fprintf(stderr, "full\n");
            return EXIT_FAILURE;
        } else {
            printf("%d\n", PRIMES[i]);
        }
    }

    // Print the items from the top.
    while (stack.size > 0) {
        printf(
            "%d\n",
            stack.items[--stack.size]
        );
    }
    do {
        stack.size++;
    } while (stack.size < 2);
    return EXIT_SUCCESS;
}
