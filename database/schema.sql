CREATE TABLE books (
    id VARCHAR PRIMARY KEY,
    title VARCHAR NOT NULL,
    author VARCHAR NOT NULL,
    category VARCHAR NOT NULL,
    price DECIMAL(8, 2) NOT NULL,
    qty INTEGER NOT NULL DEFAULT 0,
    status VARCHAR NOT NULL DEFAULT 'Available',
    created_at DATETIME,
    updated_at DATETIME
);
