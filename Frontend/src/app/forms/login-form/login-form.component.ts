import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import {MatRadioModule} from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import {
  MatBottomSheet,
  MatBottomSheetModule,
} from '@angular/material/bottom-sheet';
import { ForgotPasswordSheetComponent } from '../forgot-password-sheet/forgot-password-sheet.component';
import { ArtistStore } from '../../stores/artist.store';
import { UserStore } from '../../stores/user.store';
import { SnackBarService } from '../../shared/snack-bar.service';
import { Artist } from '../../models/artist';
import { User } from '../../models/user';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-form',
  standalone: true,
  imports: [MatCardModule, MatTabsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatRadioModule,
    ReactiveFormsModule,
    RouterModule,
    MatBottomSheetModule
  ],
  providers: [ArtistStore, UserStore],
  templateUrl: './login-form.component.html',
  styleUrl: './login-form.component.scss',
})
export class LoginFormComponent implements OnInit{
  readonly artistStore = inject(ArtistStore);
  readonly userStore = inject(UserStore)
  loginForm!: FormGroup;
  selectedEntity: { entity: number | null} | null = null;
  hide = true;
  errorMsg: string = '';
  errorMsgEmail: string = '';
  errorMsgPassword: string = '';
  entityList = signal<Artist[] | User[]>([]);

  constructor(private router: Router, private fb: FormBuilder, private _bottomSheet: MatBottomSheet, 
    private snackBar: SnackBarService, private authService: AuthService) {
    const navigation = this.router.getCurrentNavigation();
    const selectedEntity = navigation?.extras?.state as {entity: number};
    this.onRadioChange({value: selectedEntity?.entity});
  }
  
  ngOnInit(): void {
    this.loadAllData();
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      entity: [String(this.selectedEntity?.entity || ''), [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(15)]]
    });
  }

  loadAllData() {
    Promise.allSettled([this.artistStore.loadArtists(), this.userStore.loadUsers()]).then(results => {
      if(results) {
        this.updateEntityListData();
      }
    })
  }

  updateErrorMessage(control: string) {
    if (this.loginForm.get(control)?.hasError('required')) {
      this.errorMsg = 'You must enter a value';
    } else if (control === 'email' && this.loginForm.get(control)?.hasError('email')) {
      this.errorMsgEmail = 'Not a valid email';
    } else if (control === 'password' && (this.loginForm.get(control)?.hasError('minlength') || this.loginForm.get(control)?.hasError('maxlength'))) {
      this.errorMsgPassword = 'Password must be atleast 8 characters and maximum of 15 characters'
    } else {  
      this.errorMsg = '';
      this.errorMsgEmail = '';
      this.errorMsgPassword = '';
    }
  }

  onRadioChange(event: any) {
    if(event) {
      this.selectedEntity = { entity: Number(event?.value) };
      this.updateEntityListData();
    }
  }

  updateEntityListData() {
    this.entityList.set(this.selectedEntity?.entity === 1 ? this.artistStore.artists() : this.userStore.users());
  }

  forgotPassword() {
    const email = this.loginForm.get('email');
    if(!email?.invalid && email?.value !== '' && this.loginForm.get('entity')?.value !== '') {
      this._bottomSheet.open(ForgotPasswordSheetComponent, {
        disableClose: true,
        data: {list: this.entityList(), email: email?.value, selectedEntity: this.selectedEntity?.entity, store: this.selectedEntity?.entity === 1 ? this.artistStore : this.userStore}
      }).afterDismissed().subscribe(res => {
        if(res) {
          this.loadEntityData();
          this.updateEntityListData();
        }
      })
    }else {
      this.snackBar.info('You must enter an email and it should be valid and also choose an option for which you have to reset the password.');
    }
  }

  loadEntityData() {
    this.selectedEntity?.entity === 1 ? this.artistStore.loadArtists() : this.userStore.loadUsers();
  }

  onSubmit() {
    if(!this.loginForm.invalid && this.loginForm.get('entity')?.value !== '') {
      const email = this.loginForm.get('email')?.value;
      const password = this.loginForm.get('password')?.value;
      const reqBody = {email, password};
      let promise = this.selectedEntity?.entity === 1 ? this.artistStore.loginRequest(reqBody) : this.userStore.loginRequest(reqBody)
      promise.then(response => {
        if(response?.data && !response?.error) {
          const selectedEntity = this.selectedEntity?.entity === 1 ? 'artist' : 'user';
          this.authService.login(response.data.id, selectedEntity);
          this.router.navigate([`/dashboard/${selectedEntity}`]);
        }else{
          this.snackBar.error(response?.error?.detail || "Internal server error");
        }
      })
    }else{
      this.snackBar.error('Entity not found, please create an account if you are not created one');
    }
  }
}
