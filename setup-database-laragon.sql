-- MERS Database Setup for Laragon
-- Run this script in HeidiSQL or MySQL command line

-- Create database
CREATE DATABASE IF NOT EXISTS mers_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Create user for localhost (Laragon default)
DROP USER IF EXISTS 'mers_user'@'localhost';
CREATE USER 'mers_user'@'localhost' IDENTIFIED BY 'password';

-- Create user for 127.0.0.1 (explicit IP)
DROP USER IF EXISTS 'mers_user'@'127.0.0.1';
CREATE USER 'mers_user'@'127.0.0.1' IDENTIFIED BY 'password';

-- Create user for % (any host) - for flexibility
DROP USER IF EXISTS 'mers_user'@'%';
CREATE USER 'mers_user'@'%' IDENTIFIED BY 'password';

-- Grant all privileges on mers_db to all user instances
GRANT ALL PRIVILEGES ON mers_db.* TO 'mers_user'@'localhost';
GRANT ALL PRIVILEGES ON mers_db.* TO 'mers_user'@'127.0.0.1';
GRANT ALL PRIVILEGES ON mers_db.* TO 'mers_user'@'%';

-- Flush privileges to ensure changes take effect
FLUSH PRIVILEGES;

-- Verify user creation
SELECT User, Host FROM mysql.user WHERE User = 'mers_user';

-- Show grants for verification
SHOW GRANTS FOR 'mers_user'@'localhost';
SHOW GRANTS FOR 'mers_user'@'127.0.0.1';
SHOW GRANTS FOR 'mers_user'@'%';

-- Use the database
USE mers_db;

-- Show success message
SELECT 'Database and user setup completed successfully!' AS Status;
