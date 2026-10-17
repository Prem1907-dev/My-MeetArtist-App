import { Component, inject, OnInit, signal } from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatToolbarModule} from '@angular/material/toolbar';
import { HeaderComponent } from '../header/header.component';
import {MatCardModule} from '@angular/material/card';
import { NgFor } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { EventStore } from '../stores/event.store';
import { Events } from '../models/artist';
import { SharedService } from '../shared/shared.service';
import { MatIconModule } from '@angular/material/icon';
import {MatBadgeModule} from '@angular/material/badge';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [HeaderComponent, MatToolbarModule, MatButtonModule, MatCardModule, NgFor, RouterModule, MatIconModule, MatBadgeModule],
  providers: [EventStore],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit{
  readonly eventStore = inject(EventStore)
  latestEventsList = signal<Events[]>([]);
  constructor(public router: Router, private sharedService: SharedService) {}
  
  ngOnInit(): void {
    this.getAllLatestEvents();
  }

  getAllLatestEvents() {
    this.eventStore.getAllEvents().then(res => {
      if(res?.data && !res?.error) {
        const events = [...res.data].sort((a:any, b:any) => 
          new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime()
        ).slice(0, 6);
        this.latestEventsList.set(events);
      }
    })
  }

  getProfileImagePath(imagePath: string) {
    return this.sharedService.getUploadedImagePath(imagePath);
  }

}
