import { ProductModel } from '../models/product.model.js';

export const ProductService = {
  async getProducts(filters) {
    return await ProductModel.findAll(filters);
  },

  async getBestSellingProducts(limit = 10) {
    return await ProductModel.findBestSelling(limit);
  },

  async getProductById(id) {
    const product = await ProductModel.findById(id);
    if (!product) {
      const error = new Error('Không tìm thấy sản phẩm');
      error.statusCode = 404;
      throw error;
    }
    return product;
  },

  async createProduct(payload) {
    const stock = Number(payload.stock) || 0;
    const status = stock === 0 ? 'out_of_stock' : (payload.status || 'active');
    const id = payload.id || `PRD-${Date.now().toString().slice(-6)}`;

    return await ProductModel.create({
      ...payload,
      id,
      price: Number(payload.price),
      originalPrice: Number(payload.originalPrice || payload.price),
      stock,
      status
    });
  },

  async updateProduct(id, payload) {
    const existing = await ProductModel.findById(id);
    if (!existing) {
      const error = new Error('Không tìm thấy sản phẩm để cập nhật');
      error.statusCode = 404;
      throw error;
    }

    const stock = payload.stock !== undefined ? Number(payload.stock) : existing.stock;
    let status = payload.status || existing.status;
    if (stock === 0 && status === 'active') status = 'out_of_stock';
    if (stock > 0 && status === 'out_of_stock') status = 'active';

    return await ProductModel.update(id, {
      ...existing,
      ...payload,
      price: payload.price !== undefined ? Number(payload.price) : existing.price,
      originalPrice: payload.originalPrice !== undefined ? Number(payload.originalPrice) : existing.originalPrice,
      stock,
      status
    });
  },

  async deleteProduct(id) {
    const deleted = await ProductModel.delete(id);
    if (!deleted) {
      const error = new Error('Không tìm thấy sản phẩm để xóa');
      error.statusCode = 404;
      throw error;
    }
    return true;
  }
};