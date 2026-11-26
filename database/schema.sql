-- =====================================================================
-- EstateHub — веб-портал агентства недвижимости
-- Схема базы данных (MySQL 8.0+, совместима с MariaDB 10.6+)
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS estatehub
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE estatehub;

DROP TABLE IF EXISTS login_attempts;
DROP TABLE IF EXISTS settings;
DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS property_views;
DROP TABLE IF EXISTS viewing_requests;
DROP TABLE IF EXISTS favorites;
DROP TABLE IF EXISTS property_amenities;
DROP TABLE IF EXISTS property_images;
DROP TABLE IF EXISTS properties;
DROP TABLE IF EXISTS amenities;
DROP TABLE IF EXISTS districts;
DROP TABLE IF EXISTS property_types;
DROP TABLE IF EXISTS realtor_profiles;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- Роли
-- ---------------------------------------------------------------------
CREATE TABLE roles (
  id          TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug        VARCHAR(32)  NOT NULL,
  name        VARCHAR(64)  NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_slug (slug)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Пользователи
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id        TINYINT UNSIGNED NOT NULL,
  name           VARCHAR(120) NOT NULL,
  email          VARCHAR(190) NOT NULL,
  phone          VARCHAR(32)  NULL,
  password_hash  VARCHAR(255) NOT NULL,
  avatar_url     VARCHAR(500) NULL,
  status         ENUM('active','blocked') NOT NULL DEFAULT 'active',
  last_login_at  DATETIME NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role_id),
  KEY idx_users_status (status),
  KEY idx_users_created (created_at),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Профили риелторов (1:1 с users)
-- ---------------------------------------------------------------------
CREATE TABLE realtor_profiles (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id           INT UNSIGNED NOT NULL,
  position          VARCHAR(120) NOT NULL DEFAULT 'Риелтор',
  bio               TEXT NULL,
  experience_years  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  specialization    VARCHAR(190) NULL,
  languages         VARCHAR(190) NULL,
  whatsapp          VARCHAR(32)  NULL,
  telegram          VARCHAR(64)  NULL,
  deals_count       INT UNSIGNED NOT NULL DEFAULT 0,
  is_public         TINYINT(1) NOT NULL DEFAULT 1,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_realtor_user (user_id),
  CONSTRAINT fk_realtor_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Категории недвижимости
-- ---------------------------------------------------------------------
CREATE TABLE property_types (
  id          SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug        VARCHAR(64)  NOT NULL,
  name        VARCHAR(120) NOT NULL,
  description VARCHAR(255) NULL,
  icon        VARCHAR(64)  NOT NULL DEFAULT 'building',
  image_url   VARCHAR(500) NULL,
  sort_order  SMALLINT NOT NULL DEFAULT 0,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_property_types_slug (slug),
  UNIQUE KEY uq_property_types_name (name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Районы города
-- ---------------------------------------------------------------------
CREATE TABLE districts (
  id          SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug        VARCHAR(64)  NOT NULL,
  name        VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  image_url   VARCHAR(500) NULL,
  latitude    DECIMAL(10,7) NULL,
  longitude   DECIMAL(10,7) NULL,
  sort_order  SMALLINT NOT NULL DEFAULT 0,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_districts_slug (slug),
  UNIQUE KEY uq_districts_name (name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Удобства
-- ---------------------------------------------------------------------
CREATE TABLE amenities (
  id          SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug        VARCHAR(64)  NOT NULL,
  name        VARCHAR(120) NOT NULL,
  icon        VARCHAR(64)  NOT NULL DEFAULT 'check',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_amenities_slug (slug)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Объекты недвижимости
-- ---------------------------------------------------------------------
CREATE TABLE properties (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  realtor_id         INT UNSIGNED NOT NULL,
  property_type_id   SMALLINT UNSIGNED NOT NULL,
  district_id        SMALLINT UNSIGNED NOT NULL,
  title              VARCHAR(190) NOT NULL,
  description        TEXT NOT NULL,
  deal_type          ENUM('sale','rent') NOT NULL,
  price              DECIMAL(14,2) NOT NULL,
  currency           ENUM('KGS','USD') NOT NULL DEFAULT 'KGS',
  address            VARCHAR(255) NOT NULL,
  latitude           DECIMAL(10,7) NULL,
  longitude          DECIMAL(10,7) NULL,
  area_total         DECIMAL(8,2) NOT NULL,
  area_living        DECIMAL(8,2) NULL,
  rooms              TINYINT UNSIGNED NULL,
  floor              SMALLINT NULL,
  floors_total       SMALLINT UNSIGNED NULL,
  building_type      ENUM('monolith','brick','panel','block','wood','other') NULL,
  year_built         SMALLINT UNSIGNED NULL,
  renovation         ENUM('none','rough','cosmetic','euro','designer') NOT NULL DEFAULT 'cosmetic',
  furnished          TINYINT(1) NOT NULL DEFAULT 0,
  status             ENUM('draft','moderation','published','reserved','sold','rented','rejected','archived') NOT NULL DEFAULT 'draft',
  moderation_comment VARCHAR(500) NULL,
  is_featured        TINYINT(1) NOT NULL DEFAULT 0,
  views_count        INT UNSIGNED NOT NULL DEFAULT 0,
  published_at       DATETIME NULL,
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_properties_realtor (realtor_id),
  KEY idx_properties_type (property_type_id),
  KEY idx_properties_district (district_id),
  KEY idx_properties_status_deal (status, deal_type),
  KEY idx_properties_price (price),
  KEY idx_properties_created (created_at),
  KEY idx_properties_featured (is_featured, status),
  FULLTEXT KEY ft_properties_search (title, address),
  CONSTRAINT fk_properties_realtor FOREIGN KEY (realtor_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_properties_type FOREIGN KEY (property_type_id) REFERENCES property_types (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_properties_district FOREIGN KEY (district_id) REFERENCES districts (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_properties_price CHECK (price > 0),
  CONSTRAINT chk_properties_area CHECK (area_total > 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Фотографии объектов (1:N)
-- ---------------------------------------------------------------------
CREATE TABLE property_images (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id  INT UNSIGNED NOT NULL,
  url          VARCHAR(500) NOT NULL,
  is_cover     TINYINT(1) NOT NULL DEFAULT 0,
  sort_order   SMALLINT NOT NULL DEFAULT 0,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_images_property (property_id, sort_order),
  CONSTRAINT fk_images_property FOREIGN KEY (property_id) REFERENCES properties (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Объекты ↔ удобства (M:N)
-- ---------------------------------------------------------------------
CREATE TABLE property_amenities (
  property_id  INT UNSIGNED NOT NULL,
  amenity_id   SMALLINT UNSIGNED NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (property_id, amenity_id),
  KEY idx_pa_amenity (amenity_id),
  CONSTRAINT fk_pa_property FOREIGN KEY (property_id) REFERENCES properties (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_pa_amenity FOREIGN KEY (amenity_id) REFERENCES amenities (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Избранное (M:N users ↔ properties)
-- ---------------------------------------------------------------------
CREATE TABLE favorites (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED NOT NULL,
  property_id  INT UNSIGNED NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_favorites_user_property (user_id, property_id),
  KEY idx_favorites_property (property_id),
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_favorites_property FOREIGN KEY (property_id) REFERENCES properties (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Заявки на просмотр
-- ---------------------------------------------------------------------
CREATE TABLE viewing_requests (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id      INT UNSIGNED NOT NULL,
  user_id          INT UNSIGNED NOT NULL,
  realtor_id       INT UNSIGNED NOT NULL,
  client_name      VARCHAR(120) NOT NULL,
  client_phone     VARCHAR(32)  NOT NULL,
  client_email     VARCHAR(190) NOT NULL,
  preferred_date   DATE NOT NULL,
  preferred_time   TIME NOT NULL,
  scheduled_at     DATETIME NULL,
  comment          VARCHAR(1000) NULL,
  realtor_comment  VARCHAR(1000) NULL,
  status           ENUM('new','in_review','confirmed','rejected','completed','cancelled') NOT NULL DEFAULT 'new',
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_vr_property (property_id),
  KEY idx_vr_user (user_id, created_at),
  KEY idx_vr_realtor_status (realtor_id, status),
  KEY idx_vr_scheduled (scheduled_at),
  CONSTRAINT fk_vr_property FOREIGN KEY (property_id) REFERENCES properties (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_vr_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_vr_realtor FOREIGN KEY (realtor_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Просмотры объектов (статистика и история просмотров пользователя)
-- ---------------------------------------------------------------------
CREATE TABLE property_views (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id  INT UNSIGNED NOT NULL,
  user_id      INT UNSIGNED NULL,
  visitor_hash CHAR(64) NOT NULL,
  viewed_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_views_property_date (property_id, viewed_at),
  KEY idx_views_user (user_id, viewed_at),
  KEY idx_views_visitor (visitor_hash, property_id, viewed_at),
  CONSTRAINT fk_views_property FOREIGN KEY (property_id) REFERENCES properties (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_views_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Уведомления
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  type        VARCHAR(48)  NOT NULL,
  title       VARCHAR(190) NOT NULL,
  body        VARCHAR(500) NULL,
  link        VARCHAR(255) NULL,
  is_read     TINYINT(1) NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifications_user (user_id, is_read, created_at),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Отзывы клиентов
-- ---------------------------------------------------------------------
CREATE TABLE reviews (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED NULL,
  realtor_id   INT UNSIGNED NULL,
  author_name  VARCHAR(120) NOT NULL,
  author_role  VARCHAR(120) NULL,
  rating       TINYINT UNSIGNED NOT NULL,
  text         VARCHAR(1500) NOT NULL,
  is_demo      TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_reviews_realtor (realtor_id, is_published),
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_reviews_realtor FOREIGN KEY (realtor_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Сообщения обратной связи
-- ---------------------------------------------------------------------
CREATE TABLE contact_messages (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(120) NOT NULL,
  email       VARCHAR(190) NOT NULL,
  phone       VARCHAR(32)  NULL,
  subject     VARCHAR(190) NULL,
  message     VARCHAR(3000) NOT NULL,
  status      ENUM('new','processed') NOT NULL DEFAULT 'new',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_contact_status (status, created_at)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Настройки платформы (ключ-значение)
-- ---------------------------------------------------------------------
CREATE TABLE settings (
  setting_key   VARCHAR(64)  NOT NULL,
  setting_value VARCHAR(1000) NOT NULL,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Попытки входа (ограничение перебора паролей)
-- ---------------------------------------------------------------------
CREATE TABLE login_attempts (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ip_address    VARCHAR(45)  NOT NULL,
  email         VARCHAR(190) NOT NULL,
  attempted_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_login_attempts_ip (ip_address, attempted_at),
  KEY idx_login_attempts_email (email, attempted_at)
) ENGINE=InnoDB;
