import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../environments/environment';
import {
  DashboardOverview,
  Dataset,
  Page,
  Product,
  Review,
  User,
  UserSummary,
  Workspace,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  getCurrentUserSummary() {
    return this.http.get<UserSummary>(`${this.base}/users/me/summary`);
  }

  updateProfile(payload: { firstName: string; lastName: string; companyName: string }) {
    return this.http.put<User>(`${this.base}/users/me`, payload);
  }

  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return this.http.put<void>(`${this.base}/users/me/password`, payload);
  }

  listWorkspaces() {
    return this.http.get<Workspace[]>(`${this.base}/workspaces`);
  }

  getWorkspace(id: string) {
    return this.http.get<Workspace>(`${this.base}/workspaces/${id}`);
  }

  createWorkspace(payload: { name: string; description: string }) {
    return this.http.post<Workspace>(`${this.base}/workspaces`, payload);
  }

  updateWorkspace(id: string, payload: { name: string; description: string }) {
    return this.http.put<Workspace>(`${this.base}/workspaces/${id}`, payload);
  }

  deleteWorkspace(id: string) {
    return this.http.delete<void>(`${this.base}/workspaces/${id}`);
  }

  listDatasets(workspaceId: string) {
    return this.http.get<Dataset[]>(`${this.base}/workspaces/${workspaceId}/datasets`);
  }

  uploadDataset(workspaceId: string, file: File, name: string) {
    const body = new FormData();
    body.append('file', file);
    if (name.trim()) body.append('name', name.trim());
    return this.http.post<Dataset>(`${this.base}/workspaces/${workspaceId}/datasets`, body);
  }

  getDataset(id: string) {
    return this.http.get<Dataset>(`${this.base}/datasets/${id}`);
  }

  saveDatasetMapping(id: string, mapping: Record<string, string>) {
    return this.http.put<Dataset>(`${this.base}/datasets/${id}/mapping`, { mapping });
  }

  processDataset(id: string) {
    return this.http.post<Dataset>(`${this.base}/datasets/${id}/process`, {});
  }

  listProducts(workspaceId: string) {
    return this.http.get<Product[]>(`${this.base}/workspaces/${workspaceId}/products`);
  }

  getDashboardOverview(workspaceId: string) {
    return this.http.get<DashboardOverview>(
      `${this.base}/workspaces/${workspaceId}/dashboard/overview`,
    );
  }

  listReviews(
    workspaceId: string,
    page: number,
    filters: { minRating?: number; maxRating?: number } = {},
    size = 12,
    sort = 'createdAt,desc',
  ) {
    let params = new HttpParams()
      .set('workspaceId', workspaceId)
      .set('page', page)
      .set('size', size)
      .set('sort', sort);
    if (filters.minRating !== undefined) params = params.set('minRating', filters.minRating);
    if (filters.maxRating !== undefined) params = params.set('maxRating', filters.maxRating);
    return this.http.get<Page<Review>>(`${this.base}/reviews`, { params });
  }

  getReview(workspaceId: string, reviewId: string) {
    const params = new HttpParams().set('workspaceId', workspaceId);
    return this.http.get<Review>(`${this.base}/reviews/${reviewId}`, { params });
  }
}
