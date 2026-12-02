import { ProductService } from '../services/product.service.js';

export const ProductController = {
  async getAll(req, res, next) {
    try {
      const { search, category, brand, status } = req.query;
      const products = await ProductService.getProducts({ search, category, brand, status });
      res.json({ success: true, data: products });
    } catch (error) {
      next(error);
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