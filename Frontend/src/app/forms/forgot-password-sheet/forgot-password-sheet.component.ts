import { Component, Inject, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { SnackBarService } from '../../shared/snack-bar.service';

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
  
  constructor(private fb: FormBuilder, public _bottomSheetRef: MatBottomSheetRef<ForgotPasswordSheetComponent>, 
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: {list: any[], email: string, selectedEntity: number, store: any}, private snackBar: SnackBarService) {}

  ngOnInit(): void {
    this.forgotPasswordForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(15)]],
      cPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(15)]]
    }, {
      validators: passwordMatchValidator
    });
  }

  get f() {return this.forgotPasswordForm.controls;}

  onSubmit() {
    const entityList: any[] = this.data?.list;
    const entityDetails = entityList.find(item => { return this.data.email.toLowerCase() === item?.email.toLowerCase() });
    if(!entityDetails) {
      this.snackBar.error(`${this.data?.selectedEntity === 1 ? 'Artist' : 'User'} not found.`)
      return
    }
    if(!this.forgotPasswordForm.invalid && entityDetails) {
      const req = {
        ...entityDetails,
        password: this.forgotPasswordForm.get('password')?.value,
        isPasswordChange: true
      }
      const promise: Promise<any> = this.data?.selectedEntity === 1 ? this.data.store?.updateArtist(entityDetails?._id, req) : this.data.store?.updateUser(entityDetails?._id, req)
      promise.then(response => {
        if(response?.data && !response?.error) {
          this.snackBar.success("Passowrd reset successfully.");
          this._bottomSheetRef.dismiss(response?.data);
        }else {
          this.snackBar.error(response?.error?.detail || "Internal server error");
        }
      })
    }
  }
}
