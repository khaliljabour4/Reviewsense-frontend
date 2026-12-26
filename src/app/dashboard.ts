import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, map } from 'rxjs';
import { ApiService } from './api.service';
import { DashboardOverview, Product, Workspace } from './models';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink],
  template: `
    <section class="dashboard page-wrap">
      <div class="page-heading">
        <div>
          <p class="eyebrow">CUSTOMER FEEDBACK</p>
          <h1>Dashboard</h1>
          <p class="subheading">A clear view of the reviews and sentiment in your workspace.</p>
        </div>
        @if (workspaces().length > 0) {
          <label class="workspace-picker">
            <span>Workspace</span>
            <select [ngModel]="selectedWorkspaceId()" (ngModelChange)="selectWorkspace($event)" name="workspace">
              @for (workspace of workspaces(); track workspace.id) {
                <option [value]="workspace.id">{{ workspace.name }}</option>
              }
            </select>
          </label>
        }
      </div>

      @if (error()) { <p class="notice notice-error" role="alert">{{ error() }}</p> }

      @if (loadingWorkspaces() || loading()) {
        <div class="state-card"><span class="spinner"></span><p>Loading dashboard…</p></div>
      } @else if (error()) {
        <div class="state-card empty-state"><h2>Dashboard unavailable</h2><p>{{ error() }}</p><button class="button button-quiet" type="button" (click)="retry()">Try again</button></div>
      } @else if (workspaces().length === 0) {
        <div class="state-card empty-state">
          <span class="empty-icon">⌂</span>
          <h2>Create a workspace to begin</h2>
          <p>Upload your review data and your dashboard will turn it into practical insights.</p>
          <a class="button" routerLink="/workspaces">Create a workspace</a>
        </div>
      } @else if (overview(); as data) {
        <div class="metric-grid">
          <article class="metric-card"><span class="metric-label">Total reviews</span><strong>{{ data.totalReviews }}</strong><small>Reviews in this workspace</small></article>
          <article class="metric-card"><span class="metric-label">Analyzed</span><strong>{{ data.analyzedReviews }}</strong><small>Reviews with sentiment analysis</small></article>
          <article class="metric-card"><span class="metric-label">Average rating</span><strong>{{ data.averageRating === null ? '—' : (data.averageRating | number:'1.1-1') }}<small class="metric-suffix">{{ data.averageRating === null ? '' : ' / 5' }}</small></strong><small>Across reviews with a rating</small></article>
          <article class="metric-card"><span class="metric-label">Products</span><strong>{{ products().length }}</strong><small>Products in this workspace</small></article>
        </div>

        @if (data.totalReviews === 0) {
          <div class="state-card empty-state data-empty">
            <h2>No reviews yet</h2>
            <p>Upload a CSV dataset to see your first customer insights.</p>
            <a class="button" [routerLink]="['/workspaces', selectedWorkspaceId()]">Upload a dataset</a>
          </div>
        } @else {
          <div class="chart-grid">
            <article class="chart-card">
              <div class="chart-heading"><div><h2>Sentiment breakdown</h2><p>Reviews analyzed by sentiment</p></div><span class="chart-mark">◒</span></div>
              @if (sentimentRows().length === 0) {
                <p class="chart-empty">Sentiment analysis is not available yet.</p>
              } @else {
                <div class="bar-list">
                  @for (item of sentimentRows(); track item.label) {
                    <div class="bar-row"><div class="bar-label"><span>{{ item.label }}</span><strong>{{ item.value }}</strong></div><div class="bar-track"><span class="bar-fill" [class]="item.label.toLowerCase()" [style.width.%]="barWidth(item.value, sentimentMax())"></span></div></div>
                  }
                </div>
              }
            </article>
            <article class="chart-card">
              <div class="chart-heading"><div><h2>Reviews by product</h2><p>Imported review counts per product</p></div><span class="chart-mark">▥</span></div>
              @if (products().length === 0) {
                <p class="chart-empty">No products have been identified yet.</p>
              } @else {
                <div class="bar-list">
                  @for (product of products(); track product.id) {
                    <div class="bar-row"><div class="bar-label"><span>{{ product.name }}</span><strong>{{ product.reviewCount }}</strong></div><div class="bar-track"><span class="bar-fill product-fill" [style.width.%]="barWidth(product.reviewCount, productMax())"></span></div></div>
                  }
                </div>
              }
            </article>
          </div>

          <article class="chart-card trend-card">
            <div class="chart-heading"><div><h2>Review activity</h2><p>Review dates in the 100 latest reviews returned by the review API.</p></div></div>
            @if (trendRows().length === 0) {
              <p class="chart-empty">No review dates are available for this workspace.</p>
            } @else {
              <div class="trend-bars">
                @for (item of trendRows(); track item.date) {
                  <div class="trend-item"><span class="trend-bar-wrap"><span class="trend-bar" [style.height.%]="barWidth(item.count, trendMax())"></span></span><strong>{{ item.count }}</strong><span>{{ item.label }}</span></div>
                }
              </div>
            }
          </article>

          <article class="chart-card rating-card">
            <div class="chart-heading"><div><h2>Reviews by rating</h2><p>Counts for each rating, filtered from the workspace review endpoint.</p></div></div>
            @if (allRatingsEmpty()) {
              <p class="chart-empty">There are no ratings in the recent reviews.</p>
            } @else {
              <div class="rating-bars">
                @for (count of ratingCounts(); track $index) {
                  <div class="rating-item"><span class="rating-bar-wrap"><span class="rating-bar" [style.height.%]="barWidth(count, ratingMax())"></span></span><strong>{{ count }}</strong><span>{{ $index + 1 }} star{{ $index === 0 ? '' : 's' }}</span></div>
                }
              </div>
            }
          </article>

          <section class="recent-section">
            <div class="section-heading"><div><h2>Top-rated reviews</h2><p>The highest-rated customer feedback from this workspace.</p></div><a [routerLink]="['/reviews']" [queryParams]="{ workspaceId: selectedWorkspaceId() }">View all reviews →</a></div>
            @if (topReviews().length === 0) {
              <div class="state-card compact-state"><p>No recent reviews to show.</p></div>
            } @else {
              <div class="review-list">
                @for (review of topReviews(); track review.id) {
                  <article class="review-card">
                    <div class="review-meta"><strong>{{ review.productName || 'Customer review' }}</strong><span class="rating-stars">{{ ratingLabel(review.rating) }}</span></div>
                    <p>{{ review.reviewText }}</p>
                    <div class="review-foot"><span>{{ review.reviewDate ? (review.reviewDate | date:'mediumDate') : (review.createdAt | date:'mediumDate') }}</span>@if (review.analysis) { <span class="sentiment-tag" [class]="review.analysis.sentimentLabel.toLowerCase()">{{ review.analysis.sentimentLabel }}</span> }</div>
                  </article>
                }
              </div>
            }
          </section>
        }
      }
    </section>
  `,
  styleUrl: './dashboard.css',
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly workspaces = signal<Workspace[]>([]);
  protected readonly selectedWorkspaceId = signal('');
  protected readonly overview = signal<DashboardOverview | null>(null);
  protected readonly products = signal<Product[]>([]);
  protected readonly activityReviews = signal<DashboardOverview['recentReviews']>([]);
  protected readonly topReviews = signal<DashboardOverview['recentReviews']>([]);
  protected readonly ratingDistribution = signal<number[]>([0, 0, 0, 0, 0]);
  protected readonly loadingWorkspaces = signal(true);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.api
      .listWorkspaces()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (workspaces) => {
          this.workspaces.set(workspaces);
          this.loadingWorkspaces.set(false);
          if (workspaces.length) {
            this.selectedWorkspaceId.set(workspaces[0].id);
            this.loadWorkspaceData(workspaces[0].id);
          }
        },
        error: (error: unknown) => {
          this.loadingWorkspaces.set(false);
          this.error.set(requestError(error));
        },
      });
  }

  protected selectWorkspace(id: string): void {
    if (id && id !== this.selectedWorkspaceId()) {
      this.selectedWorkspaceId.set(id);
      this.loadWorkspaceData(id);
    }
  }

  protected retry(): void {
    if (this.selectedWorkspaceId()) {
      this.loadWorkspaceData(this.selectedWorkspaceId());
      return;
    }
    this.loadingWorkspaces.set(true);
    this.error.set('');
    this.api
      .listWorkspaces()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (workspaces) => {
          this.workspaces.set(workspaces);
          this.loadingWorkspaces.set(false);
          if (workspaces.length) {
            this.selectedWorkspaceId.set(workspaces[0].id);
            this.loadWorkspaceData(workspaces[0].id);
          }
        },
        error: (error: unknown) => {
          this.loadingWorkspaces.set(false);
          this.error.set(requestError(error));
        },
      });
  }

  protected sentimentRows(): { label: string; value: number }[] {
    const breakdown = this.overview()?.sentimentBreakdown ?? {};
    return Object.entries(breakdown)
      .map(([label, value]) => ({ label, value }))
      .filter((row) => row.value > 0);
  }

  protected sentimentMax(): number {
    return Math.max(1, ...this.sentimentRows().map((row) => row.value));
  }

  protected productMax(): number {
    return Math.max(1, ...this.products().map((product) => product.reviewCount));
  }

  protected ratingCounts(): number[] {
    return this.ratingDistribution();
  }

  protected allRatingsEmpty(): boolean {
    return this.ratingCounts().every((count) => count === 0);
  }

  protected ratingMax(): number {
    return Math.max(1, ...this.ratingCounts());
  }

  protected trendRows(): { date: string; label: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const review of this.activityReviews()) {
      const rawDate = review.reviewDate ?? review.createdAt;
      if (!rawDate) continue;
      const date = rawDate.slice(0, 10);
      counts.set(date, (counts.get(date) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .slice(-7)
      .map(([date, count]) => ({ date, label: date.slice(5), count }));
  }

  protected trendMax(): number {
    return Math.max(1, ...this.trendRows().map((row) => row.count));
  }

  protected barWidth(value: number, max: number): number {
    return value > 0 ? Math.max(4, (value / max) * 100) : 0;
  }

  protected ratingLabel(rating: number | null): string {
    return rating === null ? 'No rating' : `${'★'.repeat(Math.max(0, Math.min(5, rating)))}${'☆'.repeat(Math.max(0, 5 - rating))}`;
  }

  private loadWorkspaceData(id: string): void {
    this.loading.set(true);
    this.error.set('');
    this.overview.set(null);
    const ratingRequests = [1, 2, 3, 4, 5].map((rating) =>
      this.api
        .listReviews(id, 0, { minRating: rating, maxRating: rating }, 1)
        .pipe(map((page) => page.totalElements)),
    );
    forkJoin({
      overview: this.api.getDashboardOverview(id),
      products: this.api.listProducts(id),
      activity: this.api.listReviews(id, 0, {}, 100),
      top: this.api.listReviews(id, 0, { minRating: 1 }, 5, 'rating,desc'),
      ratings: forkJoin(ratingRequests),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ overview, products, activity, top, ratings }) => {
          this.overview.set(overview);
          this.products.set(products);
          this.activityReviews.set(activity.content);
          this.topReviews.set(top.content);
          this.ratingDistribution.set(ratings);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(requestError(error));
        },
      });
  }
}

function requestError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Could not reach ReviewSense. Check that the backend is running.';
    const body = error.error as { message?: string; detail?: string };
    return body?.message ?? body?.detail ?? 'The dashboard could not be loaded.';
  }
  return 'The dashboard could not be loaded.';
}
