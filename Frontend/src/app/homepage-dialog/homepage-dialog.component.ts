import { Component, Inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogTitle,
  MatDialogContent,
  MatDialogActions } from '@angular/material/dialog'
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Artist } from '../models/artist';
import {MatDividerModule} from '@angular/material/divider';
import {MatListModule} from '@angular/material/list';
import moment from 'moment';

interface DialogData {
  title: string,
  message: string
}

@Component({
  selector: 'app-homepage-dialog',
  standalone: true,
  imports: [
    MatFormFieldModule,
    MatInputModule,
    FormsModule,
    MatButtonModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDividerModule,
    MatListModule
  ],
  templateUrl: './homepage-dialog.component.html',
  styleUrl: './homepage-dialog.component.scss'
})
export class HomepageDialogComponent {
  artistList = signal<Artist[]>([]);
  title = signal(null);
  subtitle = signal(null);
  message = signal(null);
  constructor(
    public dialogRef: MatDialogRef<HomepageDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: Artist[] | any,
  ) {
    this.title.set(this.data?.title);
    this.subtitle.set(this.data?.subtitle);
    this.message.set(this.data?.message);
  }

  onSearch(event: any) {
    const value = event?.target?.value || '';
    const list = this.data.filter((item: Artist) => {
      return (item?.name.toLowerCase().includes(value?.toLowerCase()) || item?.artForm?.toLowerCase().includes(value?.toLowerCase()))
    })
    this.artistList.set(value ? list : []);
  }

  getFormattedDate(date: any) {
    return moment(date).format('MMM Do YYYY');
  }

  onNoClick(): void {
    this.dialogRef.close();
  }
}
