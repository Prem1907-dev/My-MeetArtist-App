import { Component, effect, input, signal } from '@angular/core';
import { Events } from '../../models/artist';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { SharedService } from '../../shared/shared.service';
import { SnackBarService } from '../../shared/snack-bar.service';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { UserArtistConnectionService } from '../../services/user-artist-connection.service';
import { User } from '../../models/user';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-user-events-board',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatIconModule, MatPaginatorModule, MatTooltipModule],
  providers: [UserArtistConnectionService],
  templateUrl: './user-events-board.component.html',
  styleUrl: './user-events-board.component.scss'
})
export class UserEventsBoardComponent {
  selectedEvents = input<Events[]>([]);
  userDetails = input<User | null>(null);
  pageSize = signal(6);
  currentPage = signal(0);
  pageSizeOptions = [6, 9, 12];
  totalRecords = signal(0);
  paginatedCards = signal<Events[]>([]);

  hidePageSize = false;
  showPageSizeOptions = true;
  showFirstLastButtons = true;

  pageEvent!: PageEvent;

  disableContactBtn = signal(false);

  constructor(private sharedService: SharedService, private snack: SnackBarService, private connectionService: UserArtistConnectionService,
    private authService: AuthService
  ){
    effect(() => {
      if(this.selectedEvents()) {
        this.updatePagination();
      }
    }, { allowSignalWrites: true })
  }

  updatePagination() {
    const event = this.selectedEvents() || [];
    const start = this.currentPage() * this.pageSize();
    this.paginatedCards.set(event.slice(start, start + this.pageSize()));
  }

  handlePageEvent(event: PageEvent) {
    this.currentPage.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.updatePagination();
  }

  getProfileImagePath(imagePath: string) {
    return this.sharedService.getUploadedImagePath(imagePath);
  }

  getArtistDetails(item: Events) {
    if(item?._id) {
      this.disableContactBtn.update(val => val = true);
      this.authService.startLoading();
      const user:any = this.userDetails();
      this.connectionService.getArtistContactDetails(item._id, user).subscribe({
        next: res => {
          if(res?.message) {
            this.snack.success(res.message || "Contact details send to your registered email");
            this.disableContactBtn.update(val => val = false);
            this.authService.stopLoading();
          }
        }
      })
    }
  }
}
