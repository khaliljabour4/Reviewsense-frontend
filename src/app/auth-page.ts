import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-auth-page',
  imports: [ReactiveFormsModule, RouterLink],
  styleUrl: './auth-page.css',
  templateUrl: './auth-page.html',
})
export class AuthPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly mode = signal<'login' | 'register'>(
    this.route.snapshot.data['mode'] === 'register' ? 'register' : 'login',
  );
  protected readonly isRegister = computed(() => this.mode() === 'register');
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly form = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: this.isRegister() ? [Validators.required, Validators.maxLength(160)] : [],
    }),
    companyName: new FormControl('', {
      nonNullable: true,
      validators: this.isRegister() ? [Validators.required, Validators.maxLength(160)] : [],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        ...(this.isRegister() ? [Validators.minLength(12), Validators.maxLength(72)] : []),
      ],
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: this.isRegister() ? [Validators.required] : [],
    }),
  }, { validators: passwordMatchValidator });

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.route.data.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => {
      const register = data['mode'] === 'register';
      this.mode.set(register ? 'register' : 'login');
      this.form.controls.fullName.setValidators(
        register ? [Validators.required, Validators.maxLength(160)] : [],
      );
      this.form.controls.companyName.setValidators(
        register ? [Validators.required, Validators.maxLength(160)] : [],
      );
      this.form.controls.password.setValidators([
        Validators.required,
        ...(register ? [Validators.minLength(12), Validators.maxLength(72)] : []),
      ]);
      this.form.controls.confirmPassword.setValidators(register ? [Validators.required] : []);
      if (!register) this.form.controls.confirmPassword.setValue('');
      this.form.controls.fullName.updateValueAndValidity();
      this.form.controls.companyName.updateValueAndValidity();
      this.form.controls.password.updateValueAndValidity();
      this.form.controls.confirmPassword.updateValueAndValidity();
      this.form.updateValueAndValidity();
    });
  }

  protected submit(): void {
    this.errorMessage.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const { fullName, companyName, email, password } = this.form.getRawValue();
    if (this.isRegister()) {
      const nameParts = fullName.trim().split(/\s+/);
      this.auth
        .register({
          email: email.trim(),
          password,
          companyName: companyName.trim(),
          firstName: nameParts.shift() ?? '',
          lastName: nameParts.join(' '),
          fullName: fullName.trim(),
        })
        .subscribe({
          next: () => {
            this.loading.set(false);
            void this.router.navigateByUrl('/dashboard');
          },
          error: (error: unknown) => this.onRequestError(error),
        });
      return;
    }

    this.auth.login(email.trim(), password).subscribe({
      next: () => {
        this.loading.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const target = returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/dashboard';
        void this.router.navigateByUrl(target);
      },
      error: (error: unknown) => this.onRequestError(error),
    });
  }

  private onRequestError(error: unknown): void {
    this.loading.set(false);
    this.errorMessage.set(apiErrorMessage(error));
  }
}

function passwordMatchValidator(control: AbstractControl) {
  const password = control.get('password')?.value;
  const confirmation = control.get('confirmPassword')?.value;
  return confirmation && password !== confirmation ? { passwordMismatch: true } : null;
}

function apiErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Something went wrong. Please try again.';
  }
  if (error.status === 0) {
    return 'Could not reach ReviewSense. Make sure the backend is running.';
  }
  if (typeof error.error === 'string') {
    return error.error;
  }
  if (typeof error.error === 'object' && error.error !== null) {
    const body = error.error as Record<string, unknown>;
    for (const key of ['message', 'detail', 'title']) {
      if (typeof body[key] === 'string') {
        return body[key];
      }
    }
  }
  return 'The request could not be completed. Check your details and try again.';
}
