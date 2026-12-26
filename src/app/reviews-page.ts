import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from './api.service';
import { Page, Review, Workspace } from './models';

@Component({
  selector: 'app-reviews-page',
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink],
  templateUrl: './reviews-page.html',
  styleUrl: './reviews-page.css',
})
export class ReviewsPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly workspaces = signal<Workspace[]>([]);
  protected readonly selectedWorkspaceId = signal('');
  protected readonly pageData = signal<Page<Review> | null>(null);
  protected readonly selectedReview = signal<Review | null>(null);
  protected readonly loadingWorkspaces = signal(true);
  protected readonly loading = signal(false);
  protected readonly loadingDetail = signal(false);
  protected readonly loadingReviewId = signal<string | null>(null);
  protected readonly error = signal('');
  protected readonly ratingFilter = signal(0);
  protected readonly currentPage = signal(0);

  ngOnInit(): void {
    this.api
      .listWorkspaces()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (workspaces) => {
          this.workspaces.set(workspaces);
          this.loadingWorkspaces.set(false);
          if (!workspaces.length) return;
          const queryWorkspace = this.route.snapshot.queryParamMap.get('workspaceId');
          const chosen = workspaces.find((workspace) => workspace.id === queryWorkspace) ?? workspaces[0];
          this.selectedWorkspaceId.set(chosen.id);
          this.loadReviews();
        },
        error: (error: unknown) => {
          this.loadingWorkspaces.set(false);
          this.error.set(requestError(error));
        },
      });
  }

  protected selectWorkspace(id: string): void {
    if (!id || id === this.selectedWorkspaceId()) return;
    this.selectedWorkspaceId.set(id);
    this.currentPage.set(0);
    this.selectedReview.set(null);
    this.loadReviews();
  }

  protected setRatingFilter(value: string): void {
    this.ratingFilter.set(Number(value));
    this.currentPage.set(0);
    this.loadReviews();
  }

  protected changePage(page: number): void {
    const data = this.pageData();
    if (!data || page < 0 || page >= data.totalPages) return;
    this.currentPage.set(page);
    this.selectedReview.set(null);
    this.loadReviews();
  }

  protected retry(): void {
    if (this.selectedWorkspaceId()) {
      this.loadReviews();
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
            const queryWorkspace = this.route.snapshot.queryParamMap.get('workspaceId');
            const chosen = workspaces.find((workspace) => workspace.id === queryWorkspace) ?? workspaces[0];
            this.selectedWorkspaceId.set(chosen.id);
            this.loadReviews();
          }
        },
        error: (error: unknown) => {
          this.loadingWorkspaces.set(false);
          this.error.set(requestError(error));
        },
      });
  }

  protected openReview(review: Review): void {
    if (this.selectedReview()?.id === review.id) {
      this.selectedReview.set(null);
      return;
    }
    this.loadingDetail.set(true);
    this.loadingReviewId.set(review.id);
    this.error.set('');
    this.api
      .getReview(this.selectedWorkspaceId(), review.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => {
          this.selectedReview.set(detail);
          this.loadingDetail.set(false);
          this.loadingReviewId.set(null);
        },
        error: (error: unknown) => {
          this.loadingDetail.set(false);
          this.loadingReviewId.set(null);
          this.error.set(requestError(error));
        },
      });
  }

  protected ratingText(rating: number | null): string {
    return rating === null ? 'No rating' : `${'★'.repeat(Math.max(0, Math.min(5, rating)))}${'☆'.repeat(Math.max(0, 5 - rating))}`;
  }

  protected get pageCount(): number {
    return this.pageData()?.totalPages ?? 0;
  }

  private loadReviews(): void {
    const workspaceId = this.selectedWorkspaceId();
    if (!workspaceId) return;
    this.loading.set(true);
    this.error.set('');
    const rating = this.ratingFilter();
    this.api
      .listReviews(workspaceId, this.currentPage(), rating ? { minRating: rating } : {})
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          this.pageData.set(page);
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
    return body?.message ?? body?.detail ?? 'The reviews could not be loaded.';
  }
  return 'The reviews could not be loaded.';
}
