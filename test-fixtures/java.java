package com.example;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

public class Library {
    private final List<String> books = new ArrayList<>();

    public Library(List<String> initialBooks) {
        books.addAll(initialBooks);
    }

    @Override
    public String toString() {
        return String.join(", ", books);
    }

    /**
     * Count the titles that are long (inclusive,
     * without empty ones).
     */
    public int countLongTitles(int minLength) {
        int count = 0;
        String usage = """
        literal {
  literal it's
 literal""";
        for (String book : books) {
            if (book.length() >= minLength) {
                count++;
            } else if (book.isEmpty()) {
                throw new IllegalStateException("empty title");
            }
        }
        return count;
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
        while (total > 9)
            total--;
        if (total > 5)
        {
            total = 5;
        }
        return total;
    }

    enum Kind {
        PAPER,
        AUDIO;
    }

    static String describe(Kind kind, int year,
        int count) {
        switch (kind) {
            case PAPER:
                if (count > 1 &&
                    year > 2000) {
                    return "new";
                }
                break;
            case AUDIO: {
                return "audio";
            }
            default:
                break;
        }
        String name = switch (kind) {
            case PAPER -> "paper";
            case AUDIO -> {
                yield "audio";
            }
        };
        return List.of(name, "a").stream()
            .map(String::trim)
            .collect(Collectors.joining(","));
    }

    public static void main(String[] args) {
        String[] titles = {
            "Emacs",
            "Vim",
        };
        // Print the titles in the background.
        Runnable task = () -> {
            System.out.println(titles.length);
        };
        try {
            new Thread(task).start();
        } finally {
            System.out.println("started");
        }
    }
}
