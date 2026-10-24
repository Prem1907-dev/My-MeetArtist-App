import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { SnackBarService } from '../../shared/snack-bar.service';
import { SharedService } from '../../shared/shared.service';
import { UserStore } from '../../stores/user.store';
import { User } from '../../models/user';
import { Artist, Events } from '../../models/artist';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ArtistConnectionModalComponent } from '../artist-connection-modal/artist-connection-modal.component';
import { ConnectionStore } from '../../stores/connection.store';
import { UserEventsBoardComponent } from '../user-events-board/user-events-board.component';
import { UserProfileInfoComponent } from '../user-profile-info/user-profile-info.component';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [MatIconModule, MatDialogModule, UserEventsBoardComponent, UserProfileInfoComponent, MatButtonModule],
  templateUrl: './user-dashboard.component.html',
  styleUrl: './user-dashboard.component.scss'
})
export class UserDashboardComponent {
  readonly userStore = inject(UserStore);
  readonly connectionStore = inject(ConnectionStore);
  userDetails = signal<User | null>(null);
  selectedUserId: any = '';
  PAGE = {
    edit: 'edit',
    events: 'events'
  }
  currentPage = signal(this.PAGE.events);
  profileImage = signal('');
  allArtistsList = signal<Artist[]>([]);
  selectedEvents = signal<Events[]>([]);
  selectedArtistIds = signal<any>([]);
  requestsCount = signal<number>(0);
  refreshClicked = signal<boolean>(false);
  constructor(private dialog: MatDialog, private authService: AuthService, private router: Router, 
    private snack: SnackBarService, private sharedService: SharedService) {
    effect(() => {
      if(this.authService.isLoggedIn() && this.authService.currentUserId()) {
        untracked(() => {
          this.userStore.userDetails() ? this.setUserDetails(this.userStore.userDetails()) : this.getCurrentUserDetails(this.authService.currentUserId());
        })  
      }else {
        this.snack.error('Please login with required credentials.');
        this.router.navigate(['/']);
      }
    })
  }
  getCurrentUserDetails(currentUserId: string | null) {
    if(currentUserId) {
      this.userStore.getUserById(currentUserId).then(res => {
        if(res?.data && !res?.error) {
          this.selectedUserId = res.data._id;
          this.setUserDetails(res.data);
        }else {
          this.snack.error("Error while fetching user details");
          this.router.navigate(['/']);
        }
      })
    }
  }

  setUserDetails(data: any) {
    this.userDetails.set(data);
    this.profileImage.set(this.userDetails()?.profile || '');
    this.authService.currentEntityDetails.set(this.userDetails());
    // if(this.userDetails()?.onboarding_completed) {
      //   this.checkIfArtistsSelectionPresent();
      // }else{
        //   this.allArtistsList().length > 0 ? this.openArtistConnectionDialog() : this.getAllArtistsList();
        // }
    if(this.userStore.artistsList().length > 0) {
      this.allArtistsList.set(this.userStore.artistsList());
      this.checkIfArtistsSelectionPresent();
    }else{
      this.getAllArtistsList;
    }
  }

  checkIfArtistsSelectionPresent() {
    if(this.connectionStore.artists_ids().length > 0) {
      this.selectedArtistIds.set(this.connectionStore.artists_ids());
      this.checkIfEventsSelectionPresent();
    }else{
      this.getSelectedArtists();
    }
  }

  checkIfEventsSelectionPresent() {
    if(this.connectionStore.events().length > 0) {
      this.selectedEvents.set(this.connectionStore.events());
    }else{
      this.getSelectedEvents();
    }
  }

  getSelectedArtists() {
    this.connectionStore.loadConnectedArtists(this.selectedUserId).then(res => {
      if(res?.data && !res.error) {
        this.selectedArtistIds.set(res.data);
        if(res.data?.length === 0) {
          this.snack.info("Please select atleast one or more artists to discover the events.");
        }
        this.getSelectedEvents();
      }
    })
  }
  
  getSelectedEvents(refresh = false) {
    this.connectionStore.getSelectedEvents(this.selectedUserId).then(res => {
      if(res?.data && !res.error) {
        this.selectedEvents.set(res.data);
        this.refreshClicked.set(refresh);
      }
    })
  }

  getAllArtistsList() {
    this.userStore.getAllArtistsList().then(res => {
      if(res?.data?.length > 0) {
        this.allArtistsList.set(res.data || []);
        this.openArtistConnectionDialog();
      }else{
        this.snack.warning("Sorry! currently there are no artists available");
      }
    })
  }
  openArtistConnectionDialog() {
    this.dialog.open(ArtistConnectionModalComponent, {
      disableClose: true,
      data: {allArtists: this.allArtistsList(), selectedArtists: this.selectedArtistIds()}
    }).afterClosed().subscribe(res => {
      if(res?.data) {
        const req: any = this.userDetails();
        this.connectionStore.makeConnectionToArtists(req, res.data).then(response => {
          if(response?.data && !response?.error) {
            if(!this.userStore.userDetails()?.onboarding_completed) {
              let updatedDetails: any = {...this.userStore.userDetails(), onboarding_completed: true}
              this.userStore.setUserDetails(updatedDetails);
              this.setUserDetails(updatedDetails);
            }else{
              this.getSelectedArtists();
            }
            this.snack.success(response.data?.message || "Artist Connected successfully.");
          }else{
            this.snack.error(response?.error?.detail || "Internal server error");
          }
        })
      }
    })
  }

  getProfileImagePath() {
    return this.sharedService.getUploadedImagePath(this.profileImage());
  }

  goTo(page: any) {
    this.currentPage.update(val => val = page);
  }

  getUserRequestsCount(count: number) {
    this.requestsCount.set(count);
  }
}
