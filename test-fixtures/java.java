package com.example;

import java.util.ArrayList;
import java.util.List;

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
