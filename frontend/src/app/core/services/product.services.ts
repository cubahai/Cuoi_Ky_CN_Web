import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product } from '../../admin/pages/products/products.component';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5000/api/products';

  getProducts(filters?: { search?: string; category?: string; brand?: string; status?: string }): Observable<ApiResponse<Product[]>> {
    let params = new HttpParams();
    if (filters?.search) params = params.set('search', filters.search);
    if (filters?.category && filters.category !== 'all') params = params.set('category', filters.category);
    if (filters?.brand && filters.brand !== 'all') params = params.set('brand', filters.brand);
    if (filters?.status && filters.status !== 'all') params = params.set('status', filters.status);

    return this.http.get<ApiResponse<Product[]>>(this.apiUrl, { params });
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