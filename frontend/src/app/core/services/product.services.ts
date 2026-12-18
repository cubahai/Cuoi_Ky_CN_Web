import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product } from '../../admin/pages/products/products.component';

export interface BestSellingProduct extends Product {
  soldCount: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: { page: number; limit: number; totalItems: number; totalPages: number };
  facets?: { brands: string[] };
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5000/api/products';

  getProducts(filters?: { search?: string; category?: string; brand?: string; status?: string; minPrice?: number; maxPrice?: number; page?: number; limit?: number; sort?: string }): Observable<ApiResponse<Product[]>> {
    let params = new HttpParams();
    if (filters?.search) params = params.set('search', filters.search);
    if (filters?.category && filters.category !== 'all') params = params.set('category', filters.category);
    if (filters?.brand && filters.brand !== 'all') params = params.set('brand', filters.brand);
    if (filters?.status && filters.status !== 'all') params = params.set('status', filters.status);
    if (filters?.minPrice !== undefined) params = params.set('minPrice', filters.minPrice);
    if (filters?.maxPrice !== undefined) params = params.set('maxPrice', filters.maxPrice);
    if (filters?.page !== undefined) params = params.set('page', filters.page);
    if (filters?.limit !== undefined) params = params.set('limit', filters.limit);
    if (filters?.sort) params = params.set('sort', filters.sort);

    return this.http.get<ApiResponse<Product[]>>(this.apiUrl, { params });
  }

  getBestSellingProducts(limit = 10): Observable<ApiResponse<BestSellingProduct[]>> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<ApiResponse<BestSellingProduct[]>>(
      this.apiUrl + '/best-selling',
      { params }
    );
  }

  getProductById(id: string): Observable<ApiResponse<Product>> {
    return this.http.get<ApiResponse<Product>>(
      `${this.apiUrl}/${encodeURIComponent(id)}`
    );
  }

  createProduct(product: Partial<Product>): Observable<ApiResponse<Product>> {
    return this.http.post<ApiResponse<Product>>(this.apiUrl, product);
  }

  updateProduct(id: string, product: Partial<Product>): Observable<ApiResponse<Product>> {
    return this.http.put<ApiResponse<Product>>(`${this.apiUrl}/${id}`, product);
  }

  deleteProduct(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.apiUrl}/${id}`);
  }

  uploadImage(file: File): Observable<ApiResponse<{ imageUrl: string; filename: string }>> {
    const formData = new FormData();
    formData.append('image', file);
    return this.http.post<ApiResponse<{ imageUrl: string; filename: string }>>(
      `${this.apiUrl}/upload-image`,
      formData
    );
  }
}
