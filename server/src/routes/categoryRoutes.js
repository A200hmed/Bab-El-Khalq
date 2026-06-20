const express = require('express');
const { getCategories, createCategory, deleteCategory } = require('../controllers/categoryController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.get('/',       getCategories);
router.post('/',      authMiddleware, createCategory);
router.delete('/:id', authMiddleware, deleteCategory);

module.exports = router;
