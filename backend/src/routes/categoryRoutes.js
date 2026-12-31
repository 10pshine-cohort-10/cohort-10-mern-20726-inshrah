const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');

const {
  create,
  getAll,
  getSingle,
  update,
  remove,
} = require('../controllers/categoryController');

const router = express.Router();

router.use(authenticateToken);

router.post('/', create);
router.get('/', getAll);
router.get('/:id', getSingle);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;
