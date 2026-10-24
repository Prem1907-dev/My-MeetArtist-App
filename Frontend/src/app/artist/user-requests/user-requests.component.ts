import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { ArtistPassRequests } from '../../models/event-pass';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectChange, MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { EventPassRequestStore } from '../../stores/event-pass-requests.store';
import { Artist } from '../../models/artist';
import { SnackBarService } from '../../shared/snack-bar.service';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import moment from 'moment';

@Component({
  selector: 'app-user-requests',
  standalone: true,
  imports: [MatTableModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatSelectModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './user-requests.component.html',
  styleUrl: './user-requests.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})

export class UserRequestsComponent{
  readonly eventPassStore = inject(EventPassRequestStore);
  artistDetails = input<Artist | null>(null);
  artistPassRequests = signal<ArtistPassRequests[]>([]);
  displayedColumns: string[] = ['name', 'event', 'profession', 'action'];
  dataSource = new MatTableDataSource<ArtistPassRequests>([]);
  actions: any[] = [
    { label: 'Pending', value: 'pending' },
    { label: 'Accepted', value: 'approved' },
    { label: 'Rejected', value: 'rejected' },
  ]
  selectedStatus = signal<string>('pending');
  loading = signal<boolean>(false);

  constructor(private snack: SnackBarService){
    effect(() => {
      if(this.artistDetails()) {
        this.getEventPassRequest(this.selectedStatus());
      }
    }, {allowSignalWrites: true})
  }

  getEventPassRequest(status: string) {
    const loaded =
      status === 'pending' ? this.eventPassStore.pendingLoaded() :
      status === 'approved' ? this.eventPassStore.approvedLoaded() :
      this.eventPassStore.rejectedLoaded();

    if (loaded) {
      this.setDataSource(status);
      return;
    }

    this.loadEventPassData(status);
  }

  loadEventPassData(status: string) {
    this.eventPassStore.loadArtistRequestsForEventPass(this.artistDetails()?._id, status).then((res: {data: ArtistPassRequests[], error: any}) => {
      if(res?.data && !res?.error) {
        this.artistPassRequests.set(res.data);
        this.dataSource.data = res.data;
        this.loading.set(false);
      }else{
        this.snack.error(res?.error?.detail || 'Internal server error');
      }
    })
  }

  setDataSource(status?: any) {
    const requests =
      status === 'pending' ? this.eventPassStore.currentPending() :
      status === 'approved' ? this.eventPassStore.currentApproved() :
      this.eventPassStore.currentRejected();
    this.dataSource.data = requests;
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  onStatusChange(event: MatSelectChange) {
    this.selectedStatus.set(event.value);
  }

  onActionBtnClicked(action: 'approved' | 'rejected', element: ArtistPassRequests) {
    this.loading.set(true);
    this.eventPassStore.decideRequestStatus(element.id, this.artistDetails()?._id, action).then(res => {
      if(res?.data && !res.error) {
        this.snack.success(res.data?.message || "Failed to update request");
        this.loadEventPassData('pending');
      }else{
        this.snack.error(res.error?.detail || "Internal server error");
      }
    })
  }

  getDateFormat(date: any) {
    return moment(date).format("MMM Do YYYY")
  }
}
