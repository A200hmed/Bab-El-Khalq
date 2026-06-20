const menuService = require('../services/menuService');

// ─── Categories ─────────────────────────────────────────────────────────────

const getCategories = (req, res, next) => {
  try {
    const categories = menuService.getCategories();
    res.json(categories);
  } catch (err) {
    next(err);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Category name is required' });
    }
    const category = menuService.createCategory(name.trim());
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const deleted = menuService.deleteCategory(Number(req.params.id));
    if (!deleted) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

module.exports = { getCategories, createCategory, deleteCategory };
