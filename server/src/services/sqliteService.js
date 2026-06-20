const db = require('../config/database');
const logger = require('../utils/logger');

class SqliteService {
  // ─── Menu Items ─────────────────────────────────────────────────────────────

  getAll() {
    const rows = db.prepare(`
      SELECT * FROM menu_items ORDER BY sort_order ASC, created_at DESC
    `).all();
    return rows.map(this._deserialize);
  }

  getById(id) {
    const row = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id);
    return row ? this._deserialize(row) : null;
  }

  create(itemData) {
    const id = Date.now().toString();
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO menu_items
        (id, name, description, price, category, image, available, ingredients, created_at, updated_at)
      VALUES
        (@id, @name, @description, @price, @category, @image, @available, @ingredients, @created_at, @updated_at)
    `);

    const row = {
      id,
      name:        itemData.name,
      description: itemData.description || '',
      price:       itemData.price,
      category:    itemData.category,
      image:       itemData.image || '',
      available:   itemData.available === false ? 0 : 1,
      ingredients: JSON.stringify(itemData.ingredients || []),
      created_at:  now,
      updated_at:  now,
    };

    stmt.run(row);

    // Ensure category exists
    db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)').run(itemData.category);

    logger.debug(`Created menu item: ${id}`);
    return this.getById(id);
  }

  update(id, itemData) {
    const existing = this.getById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const stmt = db.prepare(`
      UPDATE menu_items SET
        name        = @name,
        description = @description,
        price       = @price,
        category    = @category,
        image       = @image,
        available   = @available,
        ingredients = @ingredients,
        updated_at  = @updated_at
      WHERE id = @id
    `);

    stmt.run({
      id,
      name:        itemData.name        ?? existing.name,
      description: itemData.description ?? existing.description,
      price:       itemData.price       ?? existing.price,
      category:    itemData.category    ?? existing.category,
      image:       itemData.image       ?? existing.image,
      available:   itemData.available   === false ? 0 : 1,
      ingredients: JSON.stringify(itemData.ingredients ?? existing.ingredients),
      updated_at:  now,
    });

    // Ensure category exists
    if (itemData.category) {
      db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)').run(itemData.category);
    }

    logger.debug(`Updated menu item: ${id}`);
    return this.getById(id);
  }

  delete(id) {
    const result = db.prepare('DELETE FROM menu_items WHERE id = ?').run(id);
    return result.changes > 0;
  }

  // ─── Categories ─────────────────────────────────────────────────────────────

  getAllCategories() {
    return db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, name ASC').all();
  }

  createCategory(name) {
    const stmt = db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)');
    const result = stmt.run(name);
    return db.prepare('SELECT * FROM categories WHERE name = ?').get(name);
  }

  deleteCategory(id) {
    const result = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    return result.changes > 0;
  }

  // ─── Helpers ────────────────────────────────────────────────────────────────

  /** Convert SQLite row → JS object (parse JSON fields, normalize booleans) */
  _deserialize(row) {
    return {
      id:          row.id,
      name:        row.name,
      description: row.description || '',
      price:       row.price,
      category:    row.category,
      image:       row.image || '',
      available:   row.available === 1 || row.available === true,
      ingredients: (() => {
        try { return JSON.parse(row.ingredients || '[]'); }
        catch { return []; }
      })(),
      createdAt:   row.created_at,
      updatedAt:   row.updated_at,
    };
  }

  /** Export all items as plain array (used by GitHub sync) */
  exportAll() {
    return this.getAll();
  }
}

module.exports = new SqliteService();
