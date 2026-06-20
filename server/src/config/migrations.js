const db = require('../config/database');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

/**
 * Runs once on startup: imports menu.json into SQLite if DB is empty
 */
async function runMigrations() {
  const count = db.prepare('SELECT COUNT(*) as n FROM menu_items').get();

  if (count.n > 0) {
    logger.info(`DB already has ${count.n} items — skipping migration`);
    return;
  }

  // Look for menu.json in several locations
  const candidates = [
    path.join(__dirname, '../../../menu.json'),   // project root
    path.join(__dirname, '../../menu.json'),       // server root
  ];

  let menuJsonPath = null;
  for (const p of candidates) {
    if (fs.existsSync(p)) { menuJsonPath = p; break; }
  }

  if (!menuJsonPath) {
    logger.warn('No menu.json found for migration — starting with empty DB');
    return;
  }

  try {
    const raw = fs.readFileSync(menuJsonPath, 'utf-8');
    const items = JSON.parse(raw);

    const insert = db.prepare(`
      INSERT OR IGNORE INTO menu_items
        (id, name, description, price, category, image, available, ingredients, created_at, updated_at)
      VALUES
        (@id, @name, @description, @price, @category, @image, @available, @ingredients, @created_at, @updated_at)
    `);

    // Collect unique categories
    const categories = new Set();
    const insertCategory = db.prepare(`
      INSERT OR IGNORE INTO categories (name) VALUES (?)
    `);

    const migrate = db.transaction((rows) => {
      for (const item of rows) {
        // Normalize item
        const row = {
          id:          item.id || Date.now().toString(),
          name:        item.name || '',
          description: item.description || '',
          price:       Number(item.price) || 0,
          category:    item.category || 'عام',
          image:       item.image || '',
          available:   item.available === false ? 0 : 1,
          ingredients: JSON.stringify(item.ingredients || []),
          created_at:  item.createdAt || new Date().toISOString(),
          updated_at:  item.updatedAt || new Date().toISOString(),
        };
        insert.run(row);
        categories.add(row.category);
      }

      for (const cat of categories) {
        insertCategory.run(cat);
      }
    });

    migrate(items);
    logger.info(`Migration complete: imported ${items.length} items from menu.json`);
  } catch (err) {
    logger.error('Migration failed:', err.message);
  }
}

module.exports = { runMigrations };
