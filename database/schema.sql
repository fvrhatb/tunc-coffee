-- cPanel'de oluşturulan, utf8mb4 destekleyen MySQL/MariaDB veritabanında çalıştırın.
-- Şema tekrar uygulanabilir. İlk menüyü ve yönetici hesabını init komutu oluşturur.
CREATE TABLE IF NOT EXISTS menu_settings (
  singleton_id TINYINT UNSIGNED PRIMARY KEY,
  revision BIGINT UNSIGNED NOT NULL,
  price_effective_date DATE NOT NULL,
  settings_json JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS menu_categories (
  id VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  sort_order INT UNSIGNED NOT NULL,
  names_json JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS menu_products (
  id VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  category_id VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  sort_order INT UNSIGNED NOT NULL,
  price_tl DECIMAL(10,2) UNSIGNED NOT NULL,
  old_price_tl DECIMAL(10,2) UNSIGNED NULL,
  sold_out BOOLEAN NOT NULL,
  hidden BOOLEAN NOT NULL,
  calories_kcal INT UNSIGNED NULL,
  ingredients_json JSON NOT NULL,
  allergens_json JSON NOT NULL,
  sizes_json JSON NOT NULL,
  options_json JSON NOT NULL,
  -- Ad/açıklama (TR/EN), görsel, alerjen onayı, diyetler, rozetler, alkol/domuz ve hazırlama süresi.
  details_json JSON NOT NULL,
  CONSTRAINT fk_menu_category FOREIGN KEY (category_id) REFERENCES menu_categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS menu_admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin UNIQUE NOT NULL,
  password_hash CHAR(60) CHARACTER SET ascii NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS menu_sessions (
  token_hash BINARY(32) PRIMARY KEY,
  admin_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  INDEX (expires_at),
  CONSTRAINT fk_session_admin FOREIGN KEY (admin_id) REFERENCES menu_admins(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS menu_login_limits (
  bucket_hash BINARY(32) PRIMARY KEY,
  attempts INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  INDEX (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS site_users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  password_hash CHAR(60) CHARACTER SET ascii NULL,
  google_sub VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin UNIQUE NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS site_sessions (
  token_hash BINARY(32) PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  INDEX (expires_at),
  FOREIGN KEY (user_id) REFERENCES site_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS site_oauth_states (
  state_hash BINARY(32) PRIMARY KEY,
  verifier VARCHAR(128) CHARACTER SET ascii NOT NULL,
  nonce VARCHAR(64) CHARACTER SET ascii NOT NULL,
  expires_at DATETIME NOT NULL,
  INDEX (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS loyalty_cards (
  user_id INT UNSIGNED PRIMARY KEY,
  card_token CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  stamps TINYINT UNSIGNED NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES site_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS loyalty_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  kind ENUM('stamp','reward_earned','reward_redeemed') NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id,created_at),
  FOREIGN KEY (user_id) REFERENCES site_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS user_favorites (
  user_id INT UNSIGNED NOT NULL,
  product_id VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id,product_id),
  FOREIGN KEY (user_id) REFERENCES site_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INT UNSIGNED PRIMARY KEY,
  birth_date DATE NULL,
  gender ENUM('woman','man','nonbinary','self_described','undisclosed') NULL,
  gender_description VARCHAR(100) NULL,
  FOREIGN KEY (user_id) REFERENCES site_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS loyalty_scan_codes (
  code_hash BINARY(32) PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES site_users(id) ON DELETE CASCADE,
  INDEX (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS loyalty_transactions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  kind ENUM('stamp','reward_redeemed') NOT NULL,
  receipt_ref VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  operator_name VARCHAR(254) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_receipt (receipt_ref),
  FOREIGN KEY (user_id) REFERENCES site_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS menu_promotions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  product_ids JSON NOT NULL,
  weekdays JSON NOT NULL,
  start_time CHAR(5) CHARACTER SET ascii NOT NULL,
  end_time CHAR(5) CHARACTER SET ascii NOT NULL,
  percent DECIMAL(5,2) NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS site_announcements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title_tr VARCHAR(140) NOT NULL,
  title_en VARCHAR(140) NOT NULL DEFAULT '',
  body_tr VARCHAR(600) NOT NULL DEFAULT '',
  body_en VARCHAR(600) NOT NULL DEFAULT '',
  promotion_id INT UNSIGNED NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (promotion_id),
  FOREIGN KEY (promotion_id) REFERENCES menu_promotions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
