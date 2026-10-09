import { Component, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterModule } from '@angular/router';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import {MatSelectChange, MatSelectModule} from '@angular/material/select';
import { ArtistStore } from '../../stores/artist.store';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ProgressBarComponent } from '../../progress-bar/progress-bar.component';
import { SnackBarService } from '../../shared/snack-bar.service';
import { UserStore } from '../../stores/user.store';
import { Artist } from '../../models/artist';
import { User } from '../../models/user';

const CHECKBOX_VALUES = [
  {label: 'artist', value: 1},
  {label: 'user', value: 2}
]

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
  selector: 'app-signup-form',
  standalone: true,
  imports: [
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatRadioModule,
    MatSelectModule,
    RouterModule,
    ReactiveFormsModule,
    MatProgressBarModule,
    ProgressBarComponent
  ],
  providers: [ArtistStore, UserStore],
  templateUrl: './signup-form.component.html',
  styleUrl: './signup-form.component.scss',
})

export class SignupFormComponent implements OnInit {
  readonly artistStore = inject(ArtistStore);
  readonly userStore = inject(UserStore)
  entityForm!: FormGroup;
  checkboxEntityList = CHECKBOX_VALUES;
  selectedEntity: number = CHECKBOX_VALUES[0].value;
  hide1 = true;
  hide2 = true;
  entityList = signal<Artist[] | User[]>([]);

  constructor(private fb: FormBuilder, private snackBar: SnackBarService, private router: Router) {}

  ngOnInit(): void {
    if(this.artistStore.artists().length !== 0) {
      this.artistStore.loadArtists();
    }
    if(this.userStore.users().length !== 0) {
      this.userStore.loadUsers();
    }
    this.entityForm = this.fb.group({
      name: ['', {validators: [Validators.required, Validators.maxLength(50)], updateOn: 'blur'}],
      artOrProf: ['', {validators: [Validators.required, Validators.maxLength(15)], updateOn: 'blur'}],
      address: ['', {validators: [Validators.required, Validators.maxLength(100)], updateOn: 'blur'}],
      email: ['', {validators: [Validators.required, Validators.email], updateOn: 'blur'}],
      contact_no: ['', {validators: [Validators.required, Validators.maxLength(10), Validators.minLength(10)], updateOn: 'blur'}],
      gender: ['', {validators: [Validators.required], updateOn: 'blur'}],
      password: ['', {validators: [Validators.required, Validators.minLength(8), Validators.maxLength(15)], updateOn: 'blur'}],
      cPassword: ['', {validators: [Validators.required], updateOn: 'blur'}],
    }, {
      validators: passwordMatchValidator
    });
    this.applyControlToggle();
  }

  get f() { return this.entityForm.controls; }

  onSubmit() {
    if(!this.entityForm.invalid) {
      const keyToAdd = this.isArtist() ? 'artForm' : 'profession';
      const keyToDelete = this.isArtist() ? 'address' : 'gender';
      let newEntity: Artist | User = this.getUpdatedObject(this.entityForm.value, keyToAdd, keyToDelete);
      // if(!this.existingEntity()) {
        let promise = this.isArtist() ? this.artistStore.addArtist(newEntity) : this.userStore.addUser(newEntity);
        promise.then(response => {
          if(response?.data && !response?.error){
            this.isArtist() ? this.artistStore.loadArtists() : this.userStore.loadUsers();
            this.snackBar.success(`${this.isArtist() ? 'Artist' : 'User'} created successfully`)
            this.router.navigate(['/login'], {state: { entity: this.selectedEntity }});
            this.entityForm.reset();
          }else {
            this.snackBar.error(response?.error?.detail || 'Internal server error');
          }
        });
      // }else {
      //   this.snackBar.error(`${this.isArtist() ? 'Artist' : 'User'} already exists`);
      // }
    }
  }

  // existingEntity() {
  //   const email = this.entityForm.get('email')?.value;
  //   let exists = false;
  //   this.entityList().find(item => { 
  //     if(email.toLowerCase() === item?.email.toLowerCase()) {
  //       exists = true;
  //     }
  //   });
  //   return exists
  // }
  

  getUpdatedObject(obj: any, addKey: any, removeKey: any) {
    obj = {
      [addKey]: this.entityForm.value?.artOrProf,
      ...this.entityForm.value
    }
    Object.keys(obj).map((key) => {
      if(key === 'cPassword' || key === 'artOrProf' || key === removeKey) {
        delete obj[key]
      }
    })
    return obj
  }

  onEntityChange(event: MatSelectChange) {
    if(event) {
      this.selectedEntity = event.value || this.checkboxEntityList[0].value;
      this.applyControlToggle();
    }
  }

  applyControlToggle() {
    this.entityForm.reset();
    if(!this.isArtist()) {
      this.entityList.set([]);
      this.showControl('address')
      this.hideControl('gender')
      this.entityList.set(this.userStore.users());
    }else {
      this.entityList.set([]);
      this.hideControl('address')
      this.showControl('gender')
      this.entityList.set(this.artistStore.artists());
    }
  }

  isArtist(): boolean {
    return this.selectedEntity === this.checkboxEntityList[0].value;
  }

  private showControl(controlName: string) {
    const control = this.entityForm.get(controlName);
    control?.setValidators([Validators.required]); // Make it required
    control?.updateValueAndValidity();             // Force form to re-validate
  }

  private hideControl(controlName: string) {
    const control = this.entityForm.get(controlName);
    control?.clearValidators();                    // Remove the required rule
    control?.updateValueAndValidity();             // Force form to re-validate
  }
}
