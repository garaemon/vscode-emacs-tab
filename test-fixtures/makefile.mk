# Build the sample
CC := gcc
SOURCES = main.c \
	parse.c \
	print.c
OBJECTS = $(SOURCES:.c=.o)

ifeq ($(DEBUG),1)
CFLAGS += -g
else
CFLAGS += -O2
endif

define HELP
Targets: all clean
endef

.PHONY: all clean
all: sample

sample: $(OBJECTS)
	$(CC) -o $@ $^

%.o: %.c
	@echo "Compile (" $<
	$(CC) $(CFLAGS) -c $< \
		-o $@

clean:
	rm -f sample
	rm -f $(OBJECTS)
