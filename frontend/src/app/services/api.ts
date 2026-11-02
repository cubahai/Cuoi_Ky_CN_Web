
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private apiUrl = 'http://localhost:3000/api/hello';

  constructor(private http: HttpClient) {}

  getHello() {
    return this.http.get(this.apiUrl);
  }
}
