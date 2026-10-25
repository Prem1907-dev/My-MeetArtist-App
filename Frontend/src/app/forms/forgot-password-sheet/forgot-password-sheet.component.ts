import { Component, Inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { SnackBarService } from '../../shared/snack-bar.service';
import { AuthService } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

export const passwordMatchValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('password');
  const cPassword = control.get('cPassword');

// If fields haven't loaded yet, do nothing
  if (!password || !cPassword) return null;

  // If there's a mismatch, set the error on cPassword control
  if (password.value !== cPassword.value) {
    cPassword.setErrors({ passwordMismatch: true });
    return { passwordMismatch: true };
  } else {
    // If they match, clear the mismatch error without wiping out other errors (like 'required')
    if (cPassword.hasError('passwordMismatch')) {
      const errors = cPassword.errors;
      delete errors?.['passwordMismatch'];
      cPassword.setErrors(errors && Object.keys(errors).length > 0 ? errors : null);
    }
    return null;
  }
};

@Component({
  selector: 'app-forgot-password-sheet',
  standalone: true,
  imports: [MatFormFieldModule, MatInputModule, MatDividerModule, MatButtonModule, MatIconModule, ReactiveFormsModule],
  templateUrl: './forgot-password-sheet.component.html',
  styleUrl: './forgot-password-sheet.component.scss'
})
export class ForgotPasswordSheetComponent implements OnInit{
  forgotPasswordForm!: FormGroup;
  hide1 = true;
  hide2 = true;
  otpSendClicked = signal(false);
  otpSent = signal(false);
  
  constructor(private fb: FormBuilder, public _bottomSheetRef: MatBottomSheetRef<ForgotPasswordSheetComponent>, 
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: {email: string, selectedEntity: number, store: any}, private snackBar: SnackBarService,
    private authService: AuthService) {}

  ngOnInit(): void {
    this.forgotPasswordForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(15)]],
      cPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(15)]],
      otp: ['', [Validators.maxLength(6), Validators.minLength(6)]]
    }, {
      validators: passwordMatchValidator
    });
    this.disableFormFields()
  }

  disableFormFields() {
    Object.keys(this.forgotPasswordForm.controls).forEach(key => {
      const control = this.forgotPasswordForm.get(key); // Get individual control
      if(control?.disabled) {
        control.enable()
      }else{
        control?.disable()
      }
    });
  }

  get f() {return this.forgotPasswordForm.controls;}

  onOTPSend(resendClicked = false) {
    this.otpSendClicked.set(true);
    this.authService.startLoading();
    const entity = this.data?.selectedEntity === 2 ? 3 : this.data?.selectedEntity;
    this.authService.sendOrVerifyOTP(entity, 'send', {email: this.data.email}).subscribe({
      next: (res: any) => {
        if(res?.message) {
          this.snackBar.success(res?.message || "Something went wrong");
          this.otpSent.set(true);
          if(!resendClicked) {
            this.disableFormFields();
          }
          this.authService.stopLoading();
        }
      }, error: err => {
        const error = err as HttpErrorResponse
        this.snackBar.error(error.error?.detail || "Internal server error");
        this.authService.stopLoading();
      }
    })
  }

  onSubmit() {
    if(!this.forgotPasswordForm.invalid) {
      const req = {
        email: this.data.email,
        password: this.forgotPasswordForm.get('password')?.value,
        otp: this.forgotPasswordForm.get('otp')?.value
      }
      const entity = this.data?.selectedEntity === 2 ? 3 : this.data?.selectedEntity;
      this.authService.sendOrVerifyOTP(entity, 'verify', req).subscribe({
        next: (response:any) => {
          if(response?.message) {
            this.snackBar.success(response?.message || "Something went wrong");
            this._bottomSheetRef.dismiss(response?.message);
          }
        }, error: err => {
          const error = err as HttpErrorResponse
          this.snackBar.error(error?.error?.detail || "Internal server error");
        }
      })
    }
  }
}
