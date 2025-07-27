-- Insert a test user manually
INSERT INTO users (id, email, name, avatar_url, created_at, updated_at, role)
VALUES 
  (gen_random_uuid(), 'test@example.com', 'Test User', NULL, now(), now(), 'user');

-- Verify the insertion
SELECT * FROM users;
