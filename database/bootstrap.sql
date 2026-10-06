CREATE DATABASE IF NOT EXISTS finance_accounting CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'finance_app'@'localhost' IDENTIFIED BY 'finance_dev_local';
GRANT ALL PRIVILEGES ON finance_accounting.* TO 'finance_app'@'localhost';
FLUSH PRIVILEGES;
