const {
  createNote,
  getAllNotes,
  getTrashedNotes,
  getNoteById,
  updateNote,
  trashNote,
  restoreNote,
  permanentlyDeleteNote,
  permanentlyDeleteAnyNote,
  toggleNoteStatus,
} = require("../models/noteModel");

const isValidNoteId = (id) => {
  if (!/^\d+$/.test(id)) return false;

  const numericId = Number(id);
  return Number.isSafeInteger(numericId)
    && numericId >= 1
    && numericId <= 2147483647;
};

const normalizeCategoryId = (id) => {
  if (typeof id !== "number" && typeof id !== "string") {
    return null;
  }

  if (typeof id === "string" && !/^\d+$/.test(id)) {
    return null;
  }

  const numericId = Number(id);
  if (
    !Number.isSafeInteger(numericId)
    || numericId < 1
    || numericId > 2147483647
  ) {
    return null;
  }

  return numericId;
};

const isCategoryOwnershipViolation = (error) =>
  error.code === "23503" &&
  error.constraint === "notes_category_owner_fkey";

const isValidRequestBody = (body) =>
  body !== null && typeof body === "object" && !Array.isArray(body);

const isValidTrashToken = (token) =>
  typeof token === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);

const create = async (req, res, next) => {
  if (!isValidRequestBody(req.body)) {
    return res.status(400).json({
      success: false,
      message: "Request body must be a JSON object.",
    });
  }

  try {
    const body = req.body;
    const { title, content = "" } = body;
    const hasCategoryId = Object.prototype.hasOwnProperty.call(
      body,
      "category_id",
    );
    const categoryId = hasCategoryId && body.category_id !== null
      ? normalizeCategoryId(body.category_id)
      : null;

    if (hasCategoryId && body.category_id !== null && categoryId === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid note title is required.",
      });
    }

    if (title.trim().length > 255) {
      return res.status(400).json({
        success: false,
        message: "Title cannot exceed 255 characters.",
      });
    }

    if (typeof content !== "string") {
      return res.status(400).json({
        success: false,
        message: "Note content must be a string.",
      });
    }

    let note;
    try {
      note = await createNote(
        req.user.id,
        title.trim(),
        content,
        categoryId,
      );
    } catch (error) {
      if (isCategoryOwnershipViolation(error)) {
        return res.status(400).json({
          success: false,
          message: "Category does not exist or is not owned by this user.",
        });
      }
      throw error;
    }

    req.log?.info({ userId: req.user.id, noteId: note.id }, "Note created");

    return res.status(201).json({
      success: true,
      message: "Note created successfully.",
      note,
    });
  } catch (error) {
    next(error);
  }
};

const getAll = async (req, res, next) => {
  try {
    const notes = await getAllNotes(req.user.id);

    return res.status(200).json({
      success: true,
      count: notes.length,
      notes,
    });
  } catch (error) {
    next(error);
  }
};

const getTrash = async (req, res, next) => {
  try {
    const notes = await getTrashedNotes(req.user.id);

    return res.status(200).json({
      success: true,
      count: notes.length,
      notes,
    });
  } catch (error) {
    next(error);
  }
};

const getSingle = async (req, res, next) => {
  if (!isValidNoteId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid note ID.",
    });
  }
  try {
    const note = await getNoteById(req.params.id, req.user.id);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found.",
      });
    }

    return res.status(200).json({
      success: true,
      note,
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  if (!isValidNoteId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid note ID.",
    });
  }
  if (!isValidRequestBody(req.body)) {
    return res.status(400).json({
      success: false,
      message: "Request body must be a JSON object.",
    });
  }
  try {
    const body = req.body;
    const { title, content } = body;
    const updateCategory = Object.prototype.hasOwnProperty.call(
      body,
      "category_id",
    );
    const categoryId = updateCategory && body.category_id !== null
      ? normalizeCategoryId(body.category_id)
      : null;

    if (
      updateCategory &&
      body.category_id !== null &&
      categoryId === null
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    if (title === undefined && content === undefined && !updateCategory) {
      return res.status(400).json({
        success: false,
        message: "Provide a title or content to update.",
      });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" || !title.trim() || title.trim().length > 255)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid title (1–255 characters).",
      });
    }

    if (content !== undefined && typeof content !== "string") {
      return res.status(400).json({
        success: false,
        message: "Note content must be a string.",
      });
    }

    const note = await updateNote(
      req.params.id,
      req.user.id,
      title === undefined ? null : title.trim(),
      content === undefined ? null : content,
      categoryId,
      updateCategory,
    );

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found.",
      });
    }

    req.log?.info({ userId: req.user.id, noteId: note.id }, "Note updated");

    return res.status(200).json({
      success: true,
      message: "Note updated successfully.",
      note,
    });
  } catch (error) {
    if (isCategoryOwnershipViolation(error)) {
      return res.status(400).json({
        success: false,
        message: "Category does not exist or is not owned by this user.",
      });
    }
    next(error);
  }
};

const remove = async (req, res, next) => {
  if (!isValidNoteId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid note ID.",
    });
  }
  try {
    const deletedNote = await permanentlyDeleteAnyNote(req.params.id, req.user.id);

    if (!deletedNote) {
      return res.status(404).json({
        success: false,
        message: "Note not found.",
      });
    }

    req.log?.info(
      { userId: req.user.id, noteId: deletedNote.id },
      "Note permanently deleted",
    );

    return res.status(200).json({
      success: true,
      operation: "permanently_deleted",
      message: "Note deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

const moveToTrash = async (req, res, next) => {
  if (!isValidNoteId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid note ID.",
    });
  }

  try {
    const trashedNote = await trashNote(req.params.id, req.user.id);

    if (!trashedNote) {
      return res.status(404).json({
        success: false,
        message: "Note not found.",
      });
    }

    req.log?.info(
      { userId: req.user.id, noteId: trashedNote.id },
      "Note moved to trash",
    );

    return res.status(200).json({
      success: true,
      operation: "trashed",
      message: "Note moved to trash successfully.",
      note: trashedNote,
    });
  } catch (error) {
    next(error);
  }
};

const restore = async (req, res, next) => {
  if (!isValidNoteId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid note ID.",
    });
  }

  try {
    const note = await restoreNote(req.params.id, req.user.id);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Trashed note not found.",
      });
    }

    req.log?.info({ userId: req.user.id, noteId: note.id }, "Note restored");

    return res.status(200).json({
      success: true,
      message: "Note restored successfully.",
      note,
    });
  } catch (error) {
    next(error);
  }
};

const permanentlyDelete = async (req, res, next) => {
  if (!isValidNoteId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid note ID.",
    });
  }
  if (
    !isValidRequestBody(req.body) ||
    !isValidTrashToken(req.body.trash_token)
  ) {
    return res.status(400).json({
      success: false,
      message: "A valid trash token is required for permanent deletion.",
    });
  }

  try {
    const deletedNote = await permanentlyDeleteNote(
      req.params.id,
      req.user.id,
      req.body.trash_token,
    );

    if (!deletedNote) {
      return res.status(404).json({
        success: false,
        message: "Trashed note not found.",
      });
    }

    req.log?.info(
      { userId: req.user.id, noteId: deletedNote.id },
      "Note permanently deleted",
    );

    return res.status(200).json({
      success: true,
      operation: "permanently_deleted",
      message: "Note permanently deleted.",
    });
  } catch (error) {
    next(error);
  }
};

const toggleStatus = (statusColumn, statusName) => async (req, res, next) => {
  if (!isValidNoteId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid note ID.",
    });
  }

  try {
    const result = await toggleNoteStatus(
      req.params.id,
      req.user.id,
      statusColumn,
    );

    if (result.type === "not_found") {
      return res.status(404).json({
        success: false,
        message: "Note not found.",
      });
    }

    if (result.type === "trashed") {
      return res.status(409).json({
        success: false,
        message: "Trashed notes cannot be updated.",
      });
    }

    req.log?.info(
      { userId: req.user.id, noteId: result.note.id },
      `Note ${statusName} status toggled`,
    );

    return res.status(200).json({
      success: true,
      message: `Note ${statusName} status updated successfully.`,
      note: result.note,
    });
  } catch (error) {
    next(error);
  }
};

const toggleFavourite = toggleStatus("is_favourite", "favourite");
const togglePin = toggleStatus("is_pinned", "pin");
const toggleArchive = toggleStatus("is_archived", "archive");

module.exports = {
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
};
