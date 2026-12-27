const {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} = require("../models/categoryModel");

const isValidCategoryId = (id) => {
  if (!/^\d+$/.test(id)) {
    return false;
  }

  const numericId = Number(id);
  return Number.isSafeInteger(numericId)
    && numericId >= 1
    && numericId <= 2147483647;
};

const validateCategoryName = (name) => {
  if (typeof name !== "string") {
    return "A valid category name is required.";
  }

  const normalizedName = name.trim();
  if (!normalizedName) {
    return "A valid category name is required.";
  }
  if (normalizedName.length > 100) {
    return "Category name cannot exceed 100 characters.";
  }

  return null;
};

const create = async (req, res, next) => {
  try {
    const { name } = req.body || {};
    const validationError = validateCategoryName(name);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const normalizedName = name.trim();

    try {
      const category = await createCategory(req.user.id, normalizedName);

      req.log?.info(
        { userId: req.user.id, categoryId: category.id },
        "Category created",
      );

      return res.status(201).json({
        success: true,
        message: "Category created successfully.",
        category,
      });
    } catch (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "A category with this name already exists.",
        });
      }
      throw error;
    }
  } catch (error) {
    next(error);
  }
};

const getAll = async (req, res, next) => {
  try {
    const categories = await getAllCategories(req.user.id);

    return res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    next(error);
  }
};

const getSingle = async (req, res, next) => {
  if (!isValidCategoryId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid category ID.",
    });
  }

  try {
    const category = await getCategoryById(req.params.id, req.user.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    return res.status(200).json({
      success: true,
      category,
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  if (!isValidCategoryId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid category ID.",
    });
  }

  try {
    const { name } = req.body || {};
    const validationError = validateCategoryName(name);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const normalizedName = name.trim();

    try {
      const category = await updateCategory(
        req.params.id,
        req.user.id,
        normalizedName,
      );

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Category not found.",
        });
      }

      req.log?.info(
        { userId: req.user.id, categoryId: category.id },
        "Category updated",
      );

      return res.status(200).json({
        success: true,
        message: "Category updated successfully.",
        category,
      });
    } catch (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "A category with this name already exists.",
        });
      }
      throw error;
    }
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  if (!isValidCategoryId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid category ID.",
    });
  }

  try {
    const deletedCategory = await deleteCategory(req.params.id, req.user.id);

    if (!deletedCategory) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    req.log?.info(
      { userId: req.user.id, categoryId: deletedCategory.id },
      "Category deleted",
    );

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully.",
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
