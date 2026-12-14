import { db } from "../config/db.js";

/**
 * Initialize the videos table for showcase videos (YouTube and uploaded reels).
 */
export async function initializeVideosModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS videos (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id CHAR(36) NULL,
      title VARCHAR(255) NOT NULL DEFAULT '',
      video_id VARCHAR(1000) NOT NULL,
      thumbnail VARCHAR(1000) NOT NULL DEFAULT '',
      type VARCHAR(32) NOT NULL DEFAULT 'youtube',
      active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX videos_type_idx (type),
      INDEX videos_active_idx (active)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}
