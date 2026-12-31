
const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');

const {
  create,
  getAll,
  getTrash,
  getSingle,
  update,
  remove,
  moveToTrash,
  restore,
  permanentlyDelete,
  toggleFavourite,
  togglePin,
  toggleArchive,
} = require('../controllers/notesController');

const router = express.Router();

router.use(authenticateToken);

router.post('/', create);
router.get('/', getAll);
router.get('/trash', getTrash);
router.get('/:id', getSingle);
router.patch('/:id/restore', restore);
router.patch('/:id/favourite', toggleFavourite);
router.patch('/:id/pin', togglePin);
router.patch('/:id/archive', toggleArchive);
router.post('/:id/trash', moveToTrash);
router.put('/:id', update);
router.delete('/:id/permanent', permanentlyDelete);
router.delete('/:id', remove);

module.exports = router;
