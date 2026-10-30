import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnInit, output, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import {PageEvent, MatPaginatorModule} from '@angular/material/paginator';
import { Artist, Events } from '../../models/artist';
import { EventStore } from '../../stores/event.store';
import { AddOrEditEventDialogComponent } from '../add-or-edit-event-dialog/add-or-edit-event-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { SharedService } from '../../shared/shared.service';
import { MatTooltipModule } from '@angular/material/tooltip';
import moment from 'moment';
import { SnackBarService } from '../../shared/snack-bar.service';
import { HomepageDialogComponent } from '../../homepage-dialog/homepage-dialog.component';

@Component({
  selector: 'app-events-board',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatIconModule, MatPaginatorModule, MatTooltipModule],
  templateUrl: './events-board.component.html',
  styleUrl: './events-board.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventsBoardComponent{
  readonly eventStore = inject(EventStore);
  pageSize = signal(6);
  currentPage = signal(0);
  pageSizeOptions = [6, 9, 12];
  totalRecords = signal(0);
  rowHeight = signal("120px");
  paginatedCards = signal<Events[]>([]);

  hidePageSize = false;
  showPageSizeOptions = true;
  showFirstLastButtons = true;

  pageEvent!: PageEvent;
  artistDetails = input<Artist | null>(null);
  events = signal<Events[]>([]);
  onPageSizeUpdate = output<string>();
  onAddEvent = input(false);
  addEventClickChange = output<boolean>();
  
  constructor(public dialog: MatDialog, private sharedService: SharedService, private snack: SnackBarService) {
    effect(() => {
      const artist = this.artistDetails();
      const hasAddEvent = this.onAddEvent();
      untracked(() => {
        if(artist) {
          this.eventStore.events().length === 0 ? this.getArtistEventsList() : this.setEventsData(this.eventStore.events());
        }
        if(hasAddEvent){
          this.addOrEditEvent();
          this.addEventClickChange.emit(false);
        }
      })
    }, { allowSignalWrites: true })
  }

  getArtistEventsList(artistId?: string) {
    const id = this.artistDetails()?._id || artistId;
    if(id) {
      this.eventStore.loadEvents(id).then(res => {
        if(res?.data && !res?.error) {
          this.setEventsData(res.data);
        }
      })      
    }
  }

  setEventsData(data: any) {
    const events = [...data].sort((a:any, b:any) => 
      new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime()
    ).slice(0, 6);
    this.events.set(events);
    this.updatePagination();
    this.updatePageSize();
  }

  updatePagination() {
    const event = this.events() || [];
    const start = this.currentPage() * this.pageSize();
    this.paginatedCards.set(event.slice(start, start + this.pageSize()));
  }

  handlePageEvent(event: PageEvent) {
    this.currentPage.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.updatePagination();
    this.updatePageSize();
  }

  updatePageSize() {
    this.rowHeight.update(val => {
      if(this.pageSize() === this.pageSizeOptions[1]) {
        val = "170px"
      }else if(this.pageSize() === this.pageSizeOptions[2]) {
        val = "220px"
      }else {
        val = "120px"
      }
      return val
    })
    this.onPageSizeUpdate.emit(this.rowHeight());
  }

  addOrEditEvent(event?: Events) {
    this.dialog.open(AddOrEditEventDialogComponent, {
      disableClose: true,
      data: {
        artistDetails:this.artistDetails(),
        eventDetails: event || null
      }
    }).afterClosed().subscribe({
      next: res => {
        if(res && res?._id) {
          this.getArtistEventsList(res._id);
        }
      }
    });
  }

  getProfileImagePath(imagePath: string) {
    return this.sharedService.getUploadedImagePath(imagePath);
  }

  getTooltipText(data: Events): string {
    const posted = moment(data.postedDate).format('Do MMMM YYYY');
    let text = `Posted on: ${posted}`;
    if (data.updatedDate) {
      text += `\nLast updated on: ${moment(data.updatedDate).format('Do MMMM YYYY')}`;
    }
    return text;
  }

  deleteEvent(data: Events) {
    const details = {title: 'Delete event', message: 'Are you sure want to delete this event?'};
    this.dialog.open(HomepageDialogComponent, {
      minWidth: '350px',
      width: '650px',
      disableClose: true,
      data: details,
    }).afterClosed().subscribe({
      next: res => {
        if(data?._id && res) {
          this.eventStore.deleteEvent(data._id, this.artistDetails()?._id || '').then(res => {
            if(res?.data && !res?.error) {
              this.snack.success("Event deleted successfully");
              this.getArtistEventsList(this.artistDetails()?._id);
            }else {
              this.snack.error("Error while deleting event");
            }
          })
        }
      }
    })
  }
}
