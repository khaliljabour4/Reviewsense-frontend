export interface User {
  id: string;
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  email: string;
}

export interface UserSummary {
  id: string;
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  email: string;
  workspaceCount: number;
  datasetCount: number;
  reviewCount: number;
  analysisCount: number;
  storageProvider: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Dataset {
  id: string;
  workspaceId: string;
  name: string;
  fileName: string;
  status: 'NEEDS_MAPPING' | 'READY' | 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  headers: string[];
  mapping: Record<string, string>;
  rowCount: number;
  processedRows: number;
  acceptedReviews: number;
  rejectedRows: number;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  workspaceId: string;
  name: string;
  reviewCount: number;
  createdAt: string;
}

export interface ReviewAspect {
  aspect: string;
  sentimentLabel: string;
  confidence: number | null;
  snippet: string | null;
}

export interface ReviewAnalysis {
  sentimentLabel: string;
  confidence: number | null;
  modelVersion: string | null;
  aspects: ReviewAspect[];
}

export interface Review {
  id: string;
  sourceId: string;
  externalId: string | null;
  reviewText: string;
  productName: string | null;
  rating: number | null;
  reviewDate: string | null;
  language: string | null;
  createdAt: string;
  analysis: ReviewAnalysis | null;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface DashboardOverview {
  workspaceId: string;
  totalReviews: number;
  analyzedReviews: number;
  averageRating: number | null;
  sentimentBreakdown: Record<string, number>;
  recentReviews: Review[];
}

export const REVIEW_FIELDS = [
  { value: 'reviewText', label: 'Review text (required)' },
  { value: 'rating', label: 'Rating' },
  { value: 'reviewDate', label: 'Review date' },
  { value: 'externalId', label: 'External ID' },
  { value: 'language', label: 'Language' },
  { value: 'productName', label: 'Product name' },
] as const;
