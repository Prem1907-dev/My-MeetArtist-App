import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import {MatGridListModule} from '@angular/material/grid-list';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { EventsBoardComponent } from '../events-board/events-board.component';
import { UserRequestsComponent } from '../user-requests/user-requests.component';
import { EditProfileDialogComponent } from '../edit-profile-dialog/edit-profile-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { Artist } from '../../models/artist';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { SnackBarService } from '../../shared/snack-bar.service';
import { SharedService } from '../../shared/shared.service';
import { ArtistStore } from '../../stores/artist.store';
import { ENTITY_TYPE } from '../../shared/entity_type';
import { ArtistPassRequests } from '../../models/event-pass';

@Component({
  selector: 'app-artist-dashboard',
  standalone: true,
  imports: [MatGridListModule, MatCardModule, MatIconModule, MatDividerModule, MatListModule, MatButtonModule, EventsBoardComponent, UserRequestsComponent],
  templateUrl: './artist-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './artist-dashboard.component.scss'
})
export class ArtistDashboardComponent {
  readonly artistStore = inject(ArtistStore);
  artistDetails = signal<Artist | null>(null);
  PAGE = {
    edit: 'edit',
    events: 'events',
    requests: 'requests'
  }
  currentPage = signal(this.PAGE.events);
  profileImage = signal('');
  rowHeight = signal("120px");
  isAddEventClicked = signal(false);

  constructor(public dialog: MatDialog, private authService: AuthService, private router: Router, 
              private snack: SnackBarService, private sharedService: SharedService) {
    effect(() => {
      if(this.authService.isLoggedIn()) {
        this.artistStore.artistDetails() ? this.setArtistData(this.artistStore.artistDetails()) : this.getCurrentArtistDetails(this.authService.currentUserId() || '');
      }else {
        this.snack.error('Please login with required credentials.');
        this.router.navigate(['/']);
      }
    }, {allowSignalWrites: true})
  }
  getCurrentArtistDetails(currentArtistId: string) {
    if(currentArtistId && currentArtistId != '') {
      this.artistStore.getArtistById(currentArtistId).then(res => {
        if(res?.data && !res?.error) {
          this.setArtistData(res.data);
        }else {
          this.snack.error("Error while fetching artist details");
          this.router.navigate(['/']);
        }
      })
    }
  }
  
  setArtistData(data: any) {
    this.artistDetails.set(data);
    this.profileImage.set(this.artistDetails()?.profile || '');
    this.authService.currentEntityDetails.set(this.artistDetails());
  }

  getProfileImagePath() {
    return this.sharedService.getUploadedImagePath(this.profileImage());
  }

  goTo(page: any) {
    if(page === this.PAGE.edit) {
      this.openEditProfileDialog();
    }else{
      this.currentPage.update(val => val = page);
    }
  }

  openEditProfileDialog() {
    this.dialog.open(EditProfileDialogComponent, {
      disableClose: true,
      data: { type: ENTITY_TYPE.artist, entityDetails: this.artistDetails() }
    }).afterClosed().subscribe({
      next: res => {
        if(res?.data) {
          this.getCurrentArtistDetails(this.artistDetails()?._id || '');
        }
      }
    });
  }

  addEventByArtist() {
    this.isAddEventClicked.set(true);
  }

  onPageSizeUpdate(event: any) {
    this.rowHeight.set(event);
  }
}
