const ProductService = require('../models/ProductService');

// @desc    Create product or service
// @route   POST /api/v1/products
// @access  Private
const createProduct = async (req, res, next) => {
  try {
    const { name, sku, description, category, unitPrice, unit, taxRate } = req.body;
    const organizationId = req.organizationId;

    if (!name || unitPrice === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide name and unit price' });
    }

    const product = await ProductService.create({
      organizationId,
      name,
      sku,
      description,
      category,
      unitPrice,
      unit: unit || 'unit',
      taxRate: taxRate || 0
    });

    res.status(201).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all products/services
// @route   GET /api/v1/products
// @access  Private
const getProducts = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const { category, search, activeOnly } = req.query;

    let query = { organizationId };
    if (category) query.category = category;
    if (activeOnly === 'true') query.isActive = true;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const products = await ProductService.find(query).sort({ name: 1 });
    res.status(200).json({ success: true, count: products.length, data: products });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product/service
// @route   GET /api/v1/products/:id
// @access  Private
const getProductById = async (req, res, next) => {
  try {
    const product = await ProductService.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product or service not found' });
    }
    res.status(200).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

// @desc    Update product/service
// @route   PUT /api/v1/products/:id
// @access  Private
const updateProduct = async (req, res, next) => {
  try {
    const { name, sku, description, category, unitPrice, unit, taxRate, isActive } = req.body;
    let product = await ProductService.findOne({ _id: req.params.id, organizationId: req.organizationId });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product or service not found' });
    }

    product = await ProductService.findByIdAndUpdate(
      req.params.id,
      { name, sku, description, category, unitPrice, unit, taxRate, isActive },
      { new: true, runValidators: true }
    );

    res.status(200).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product/service
// @route   DELETE /api/v1/products/:id
// @access  Private
const deleteProduct = async (req, res, next) => {
  try {
    const product = await ProductService.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product or service not found' });
    }

    await ProductService.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Product or service deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct
};
