const sqliteService = require('./sqliteService');
const githubService = require('./githubService');
const { validateMenuItem } = require('../validators/menuValidator');
const logger = require('../utils/logger');

// Whether to sync to GitHub after each write (set GITHUB_SYNC=true in .env)
const GITHUB_SYNC = process.env.GITHUB_SYNC === 'true';

class MenuService {
  // ─── Read ────────────────────────────────────────────────────────────────

  async getMenu() {
    return sqliteService.getAll();
  }

  async getMenuById(id) {
    return sqliteService.getById(id);
  }

  // ─── Write ───────────────────────────────────────────────────────────────

  async createItem(itemData) {
    const { error, value } = validateMenuItem(itemData);
    if (error) throw new Error(`Validation error: ${error.details[0].message}`);

    const newItem = sqliteService.create(value);
    this._syncToGithub('Add item');
    return newItem;
  }

  async updateItem(id, itemData) {
    const { error, value } = validateMenuItem(itemData);
    if (error) throw new Error(`Validation error: ${error.details[0].message}`);

    const existing = sqliteService.getById(id);
    if (!existing) throw new Error('Item not found');

    const updated = sqliteService.update(id, value);
    this._syncToGithub('Update item');
    return updated;
  }

  async deleteItem(id) {
    const existing = sqliteService.getById(id);
    if (!existing) throw new Error('Item not found');

    const deleted = sqliteService.delete(id);
    this._syncToGithub('Delete item');
    return deleted;
  }

  // ─── Categories ──────────────────────────────────────────────────────────

  getCategories() {
    return sqliteService.getAllCategories();
  }

  createCategory(name) {
    return sqliteService.createCategory(name);
  }

  deleteCategory(id) {
    return sqliteService.deleteCategory(id);
  }

  // ─── GitHub Backup (fire-and-forget) ─────────────────────────────────────

  _syncToGithub(message) {
    if (!GITHUB_SYNC) return;
    // Non-blocking: runs in background, failures are logged only
    setImmediate(async () => {
      try {
        const menu = sqliteService.exportAll();
        await githubService.writeMenu(menu, message);
        logger.info('GitHub sync completed');
      } catch (err) {
        logger.warn(`GitHub sync failed (non-critical): ${err.message}`);
      }
    });
  }
}

module.exports = new MenuService();
