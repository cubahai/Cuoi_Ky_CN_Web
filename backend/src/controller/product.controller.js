import { ProductService } from '../services/product.service.js';

export const ProductController = {
  async getAll(req, res, next) {
    try {
      const { search, category, brand, status, minPrice: rawMinPrice, maxPrice: rawMaxPrice } = req.query;
      const paginated = req.query.page !== undefined || req.query.limit !== undefined;
      const parsePositiveInteger = (value, fallback, maximum) => {
        if (value === undefined) return fallback;
        if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return NaN;
        const parsed = Number(value);
        return parsed <= maximum ? parsed : NaN;
      };
      const page = parsePositiveInteger(req.query.page, 1, Number.MAX_SAFE_INTEGER);
      const limit = parsePositiveInteger(req.query.limit, 12, 100);
      const sort = req.query.sort || 'default';
      const parsePrice = value => {
        if (value === undefined) return undefined;
        if (typeof value !== 'string' || !value.trim()) return NaN;
        const price = Number(value);
        return Number.isFinite(price) && price >= 0 ? price : NaN;
      };
      const minPrice = parsePrice(rawMinPrice);
      const maxPrice = parsePrice(rawMaxPrice);

      if (
        Number.isNaN(minPrice) ||
        Number.isNaN(maxPrice) ||
        Number.isNaN(page) ||
        Number.isNaN(limit) ||
        !['default', 'price-asc', 'price-desc'].includes(sort) ||
        (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Khoảng giá không hợp lệ.'
        });
      }

      const products = await ProductService.getProducts({
        search, category, brand, status, minPrice, maxPrice,
        ...(paginated ? { page, limit, sort } : {})
      });
      if (paginated) {
        return res.json({
          success: true,
          data: products.data,
          pagination: products.pagination,
          facets: products.facets
        });
      }
      res.json({ success: true, data: products });
    } catch (error) {
      next(error);
    }
  },

  async getBestSelling(req, res, next) {
    const rawLimit = req.query.limit;
    let limit = 10;

    if (rawLimit !== undefined) {
      if (
        typeof rawLimit !== 'string' ||
        !/^[1-9]\d*$/.test(rawLimit) ||
        Number(rawLimit) > 10
      ) {
        return res.status(400).json({
          success: false,
          message: 'Limit phải là số nguyên từ 1 đến 10.'
        });
      }

      limit = Number(rawLimit);
    }

    try {
      const products = await ProductService.getBestSellingProducts(limit);
      return res.json({ success: true, data: products });
    } catch (error) {
      return next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const product = await ProductService.getProductById(req.params.id);
      res.json({ success: true, data: product });
    } catch (error) {
      next(error);
    }
  },

  async uploadImage(req, res, next) {
    try {
      if (!req.file) {
        const error = new Error('Vui lòng chọn file ảnh để tải lên');
        error.statusCode = 400;
        throw error;
      }

      const imageUrl = `${req.protocol}://${req.get('host')}/uploads/products/${req.file.filename}`;
      res.status(201).json({
        success: true,
        data: {
          imageUrl,
          filename: req.file.filename,
        },
        message: 'Tải ảnh sản phẩm thành công',
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const created = await ProductService.createProduct(req.body);
      res.status(201).json({ success: true, data: created, message: 'Thêm sản phẩm thành công' });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const updated = await ProductService.updateProduct(req.params.id, req.body);
      res.json({ success: true, data: updated, message: 'Cập nhật sản phẩm thành công' });
    } catch (error) {
      next(error);
    }
  },

  async remove(req, res, next) {
    try {
      await ProductService.deleteProduct(req.params.id);
      res.json({ success: true, message: 'Đã xóa sản phẩm' });
    } catch (error) {
      next(error);
    }
  }
};
