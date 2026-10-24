import { Component, effect, inject, input, output, signal } from '@angular/core';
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
import { EventPassRequestStore } from '../../stores/event-pass-requests.store';
import { EventPassRequest } from '../../models/event-pass';

@Component({
  selector: 'app-user-events-board',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatIconModule, MatPaginatorModule, MatTooltipModule],
  providers: [UserArtistConnectionService],
  templateUrl: './user-events-board.component.html',
  styleUrl: './user-events-board.component.scss'
})
export class UserEventsBoardComponent {
  readonly eventPassStore = inject(EventPassRequestStore);
  selectedEvents = input<Events[]>([]);
  userDetails = input<User | null>(null);
  refreshClicked = input<boolean>(false);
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
  userRequests = signal<EventPassRequest[]>([]);
  sendUserRequestsCount = output<number>();

  constructor(private sharedService: SharedService, private snack: SnackBarService, private connectionService: UserArtistConnectionService,
    private authService: AuthService
  ){
    effect(() => {
      if(this.selectedEvents() || this.refreshClicked()) {
        this.updatePagination();
        this.loadUsersRequests();
      }
    }, { allowSignalWrites: true })
  }

  loadUsersRequests() {
    if(!this.refreshClicked() && (this.eventPassStore.userPassRequests() && this.eventPassStore.userPassRequests()?.length === this.userRequests()?.length)) {
      this.userRequests.set(this.eventPassStore.userPassRequests());
    }else{
      this.eventPassStore.getUserRequests(this.userDetails()?._id).then(res => {
        if(res?.data && !res?.error) {
          this.userRequests.set(res.data);
          this.sendUserRequestsCount.emit(this.userRequests().length);
        }
      })
    }
  }

  getRequestIcon(element: Events): any {
    let icon = 'arrow_outward';
    let downloaded: boolean | null | undefined = false;
    const requestFound: EventPassRequest | undefined = this.userRequests().find(val => val.event_id === element._id);
    if(requestFound) {
      icon = requestFound.status === 'pending' ? 'pending' : requestFound.status === 'approved' ? 'download' : 'block',
      downloaded = requestFound.downloaded
    }
    return {icon, downloaded, request_id: requestFound?.id, pass_number: requestFound?.pass_number}
  }

  getTooltipText(icon: string) {
    let text = 'Send pass request'
    switch(icon) {
      case 'pending': text = 'Request pending'
        break;
      case 'download': text = 'Download event pass'
        break;
      case 'block': text = 'Request rejected'
        break;
      default: text
    }
    return text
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
  
  makePassRequestToArtist(event: Events) {
    this.disableContactBtn.update(val => val = true);
    this.eventPassStore.requestPass(this.userDetails()?._id, event._id).then(res => {
      if(res?.data && !res?.error) {
        const response = res.data as { message: string, request_id: string, status: string };
        this.disableContactBtn.update(val => val = false);
        this.snack.success(response?.message || "Internal server error");
      }
    })
  }

  downloadYourPass(event: Events) {
    this.disableContactBtn.update(val => val = true);
    const request = this.getRequestIcon(event);
    this.eventPassStore.downloadPassAsPDF(request?.request_id, this.userDetails()?._id).then(res => {
      if(res?.data && !res?.error) {
        const url = URL.createObjectURL(res.data);
        const link = document.createElement('a');

        link.href = url;
        link.download =
          `MeetArtist-${request?.pass_number ?? request?.request_id}.pdf`;

        link.click();
        URL.revokeObjectURL(url);
        this.disableContactBtn.update(val => val = false);
        this.snack.success("Congratulations! Your pass is being downloaded");
      }
    })
  }
}
