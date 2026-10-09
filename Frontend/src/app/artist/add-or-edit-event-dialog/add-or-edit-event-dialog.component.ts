import { ChangeDetectionStrategy, Component, inject, Inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Artist, Events } from '../../models/artist';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { ArtistStore } from '../../stores/artist.store';
import { SnackBarService } from '../../shared/snack-bar.service';
import { MatDatepickerModule } from '@angular/material/datepicker'
import moment from 'moment';
import { provideNativeDateAdapter } from '@angular/material/core';
import { EventStore } from '../../stores/event.store';
import { ENTITY_TYPE } from '../../shared/entity_type';
import { SharedService } from '../../shared/shared.service';

@Component({
  selector: 'app-add-or-edit-event-dialog',
  standalone: true,
  imports: [MatInputModule, MatFormFieldModule, MatCardModule, MatButtonModule, ReactiveFormsModule, MatDatepickerModule],
  providers: [ArtistStore, EventStore, provideNativeDateAdapter()],
  templateUrl: './add-or-edit-event-dialog.component.html',
  styleUrl: './add-or-edit-event-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddOrEditEventDialogComponent {
  readonly eventStore = inject(EventStore);
  readonly artistStore = inject(ArtistStore);
  today = new Date();
  artistDetails = signal<Artist | null>(null);
  eventDetails = signal<Events | null>(null);
  editForm!: FormGroup;
  selectedFile = signal<any>('');

  constructor(public dialogRef: MatDialogRef<AddOrEditEventDialogComponent>, @Inject(MAT_DIALOG_DATA) private data: {artistDetails: Artist, eventDetails?: Events}, 
  private fb: FormBuilder, private snack: SnackBarService) {
    if(this.data?.artistDetails) {
      this.artistDetails.set(this.data.artistDetails);
    }
    if(this.data?.eventDetails) {
      this.eventDetails.set(this.data.eventDetails);
    }
  }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      image: [''],
      title: ['', {validators: [Validators.required, Validators.maxLength(25)], updateOn: 'blur'}],
      description: ['', {validators: [Validators.required, Validators.maxLength(100)], updateOn: 'blur'}],
      dataAndTime: ['', {validators: [Validators.required, Validators.maxLength(15)], updateOn: 'blur'}],
    })
    if(this.eventDetails()) {
      this.editForm.patchValue({
        title: this.eventDetails()?.title,
        description: this.eventDetails()?.description,
        dataAndTime: moment(this.eventDetails()?.dataAndTime, 'MM/DD/YYYY').toDate()
      }, {onlySelf: true})
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      const formData = new FormData();
      formData.append("file", input.files[0]);
      this.selectedFile.set(formData);
    }
  }

  validateUploadedImage() {
    if(!this.selectedFile()) return;
    this.artistStore.uploadImage(this.selectedFile(), ENTITY_TYPE.event).then(res => {
      if(res?.detail) {
        this.snack.error(res.detail || 'Internal server error');
        return;
      }
      this.updateDetails(res?.path)
    });
  }
  
  updateDetails(imagePath: any) {
    if(!this.editForm.invalid) {
      const event: Events = {
        image: imagePath ? imagePath : this.editForm.get('image')?.value,
        title: this.editForm.get('title')?.value,
        description: this.editForm.get('description')?.value,
        dataAndTime: moment(this.editForm.get('dataAndTime')?.value).format("MM/DD/YYYY HH:MM")
      }
      const promise: Promise<any> = !this.eventDetails() ? this.eventStore.addEvent(event, this.artistDetails()?._id || '') : this.eventStore.updateEvent(this.eventDetails()?._id || '', this.artistDetails()?._id || '', event);
      promise.then(res => {
        if(res?.data && !res?.error) {
          this.snack.success(`Event ${!this.eventDetails() ? 'added' : 'updated'} successfully.`)
          this.dialogRef.close(res.data);
        }else {
          this.snack.error(res.error?.detail || 'Error while updating event details')
        }
      })
    }
  }
}
