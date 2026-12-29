CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TIMESTAMP
);

CREATE INDEX users_name ON users (name);

-- Insert the first users.
INSERT INTO users (id, name) VALUES (
    1,
    'alice'
);

SELECT name FROM users WHERE id IN (
    SELECT user_id FROM orders WHERE total > (
        100
    )
);
