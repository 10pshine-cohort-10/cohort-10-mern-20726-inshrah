const {
  createNote,
  getAllNotes,
  getNoteById,
  updateNote,
  deleteNote,
} = require("../models/noteModel");

const isValidNoteId = (id) => /^\d+$/.test(id) && Number(id) > 0;

const create = async (req, res, next) => {
  try {
    const { title, content = "" } = req.body;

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

    const note = await createNote(req.user.id, title.trim(), content);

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
  try {
    const { title, content } = req.body;

    if (title === undefined && content === undefined) {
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
    const deletedNote = await deleteNote(req.params.id, req.user.id);

    if (!deletedNote) {
      return res.status(404).json({
        success: false,
        message: "Note not found.",
      });
    }

    req.log?.info(
      { userId: req.user.id, noteId: deletedNote.id },
      "Note deleted",
    );

    return res.status(200).json({
      success: true,
      message: "Note deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
  getAll,
  getSingle,
  update,
  remove,
};
