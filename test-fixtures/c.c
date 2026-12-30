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

/* Control statements without braces. */
static int sum_until(int limit) {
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

/* Statements in several lines. */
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
