import { Component, effect, inject, OnInit, signal } from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatToolbarModule} from '@angular/material/toolbar';
import { HomeComponent } from '../home/home.component';
import {MatInputModule} from '@angular/material/input';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatDialog} from '@angular/material/dialog'
import { HomepageDialogComponent } from '../homepage-dialog/homepage-dialog.component';
import {MatIconModule} from '@angular/material/icon'
import { Router, RouterModule } from '@angular/router';
import { Artist } from '../models/artist';
import { SnackBarService } from '../shared/snack-bar.service';
import {MatMenuModule} from '@angular/material/menu';
import { AuthService } from '../services/auth.service';
import { ProgressBarComponent } from '../progress-bar/progress-bar.component';
import { SharedService } from '../shared/shared.service';
import { AppStore } from '../app.store';
import { UserStore } from '../stores/user.store';
import { ArtistStore } from '../stores/artist.store';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [HomeComponent, MatToolbarModule, MatButtonModule, MatInputModule, MatFormFieldModule, HomepageDialogComponent, MatIconModule,
    RouterModule, MatMenuModule, ProgressBarComponent, MatProgressSpinnerModule
  ],
  providers: [AppStore],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnInit{
  readonly userStore = inject(UserStore);
  readonly artistStore = inject(ArtistStore);
  readonly appStore = inject(AppStore);
  artistsList = signal<Artist[]>([]);
  currentArtist = signal<Artist | null>(null);
  profileImage = signal('');
  isLoading = signal(false);
  constructor(public dialog: MatDialog, private router: Router, private snackBar: SnackBarService, 
              public authService: AuthService, private sharedService: SharedService) {
    effect(() => {
      this.getCurrentUserDetails();
    }, { allowSignalWrites: true })
  }
  
  ngOnInit(): void {
    this.userStore.getAllArtistsList().then((response:any) => {
      if(response?.data && !response.error) {
        this.artistsList.set(response?.data);
      }else {
        this.snackBar.error(response?.error?.detail || 'Oops..! something went wrong');
      }
    })
  }

  getCurrentUserDetails() {
    if(this.authService.isLoggedIn()) {
      this.currentArtist.set(this.authService.currentEntityDetails());
    }
    this.profileImage.set(this.currentArtist()?.profile || '');
  }

  getProfileImagePath() {
    return this.sharedService.getUploadedImagePath(this.profileImage());
  }

  openDialog(hasMessage = false) {
    const data = hasMessage ? {title: 'Permanantly delete account', subtitle: 'Note: Your account and all associated data will be permanantly deleted from MeetArtist.', message: 'Are you sure want to delete your account?'} : this.artistsList()
    this.dialog.open(HomepageDialogComponent, {
      minWidth: '350px',
      width: '650px',
      disableClose: true,
      data,
    }).afterClosed().subscribe({
      next: res => {
        if(res) {
          this.proceedToDeleteEntityAccount();
        }
      }
    })
  }

  proceedToDeleteEntityAccount() {
    const entityId:any = this.currentArtist()?._id;
    if (entityId) {
      this.isLoading.set(true);
      const promise:Promise<any> = this.authService.isLoggedIn() && this.authService.loginType() === 'artist' ? this.artistStore.deleteArtistAndData(entityId) :
                                    this.userStore.deleteUserAndData(entityId)
      promise.then(response => {
        if(response?.data && !response?.error) {
          this.isLoading.set(false);
          this.snackBar.success(response?.data?.message || "Something went wrong");
          this.onLogout();
        }else{
          this.isLoading.set(false);
          this.snackBar.error(response?.error?.detail || "Internal server error");
        }
      })
    }
  }

  goToForm(path: string) {
    if(path === '/' && this.authService.isLoggedIn()) this.onLogout();
    this.router.navigate([path])
  }

  onLogout() {
    const loginType = this.authService.loginType();
    if(loginType === 'artist') {
      this.appStore.artistStoreReset();
      this.appStore.eventPassStoreReset(loginType);
    }
    if(loginType === 'user') {
      this.appStore.userStoreReset();
      this.appStore.connectionStoreReset();
      this.appStore.eventStoreReset();
      this.appStore.eventPassStoreReset(loginType);
    }
    this.authService.logout();
  }
}
