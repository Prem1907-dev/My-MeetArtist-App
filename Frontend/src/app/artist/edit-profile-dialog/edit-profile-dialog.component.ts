import { ChangeDetectionStrategy, Component, inject, Inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Artist } from '../../models/artist';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { ArtistStore } from '../../stores/artist.store';
import { SnackBarService } from '../../shared/snack-bar.service';
import { ENTITY_TYPE } from '../../shared/entity_type';
import { User } from '../../models/user';
import { UserStore } from '../../stores/user.store';

@Component({
  selector: 'app-edit-profile-dialog',
  standalone: true,
  imports: [MatInputModule, MatFormFieldModule, MatCardModule, MatButtonModule, ReactiveFormsModule],
  providers: [ArtistStore, UserStore],
  templateUrl: './edit-profile-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './edit-profile-dialog.component.scss'
})
export class EditProfileDialogComponent implements OnInit{
  readonly artistStore = inject(ArtistStore);
  readonly userStore = inject(UserStore);
  entityDetails = signal<Artist | User | null>(null);
  editForm!: FormGroup;
  selectedFile = signal<any>('');
  entityType = signal<any>(null);

  constructor(public dialogRef: MatDialogRef<EditProfileDialogComponent>, @Inject(MAT_DIALOG_DATA) private data: {type: string, entityDetails: Artist | User}, 
  private fb: FormBuilder, private snack: SnackBarService) {
    if(this.data) {
      this.entityDetails.set(this.data.entityDetails);
      this.entityType.set(this.data.type === ENTITY_TYPE.artist ? ENTITY_TYPE.artist : ENTITY_TYPE.user);
    }
  }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      profile: [''],
      name: ['', {validators: [Validators.required, Validators.maxLength(50)], updateOn: 'blur'}],
    })
    const details: any = this.entityDetails()
    if(this.entityType() === ENTITY_TYPE.artist) {
      this.editForm.addControl('artForm', new FormControl(details?.artForm));
      this.editForm.controls['artForm'].addValidators([Validators.required, Validators.maxLength(15)]);
    }else{
      this.editForm.addControl('profession', new FormControl(details?.profession));
      this.editForm.addControl('contact_no', new FormControl(details?.contact_no));
      this.editForm.addControl('address', new FormControl(details?.address));
      this.editForm.controls['profession'].addValidators([Validators.required, Validators.maxLength(15)]);
      this.editForm.controls['contact_no'].addValidators([Validators.required, Validators.maxLength(10), Validators.minLength(10)]);
      this.editForm.controls['address'].addValidators([Validators.required, Validators.maxLength(100)]);
    }
    if(this.entityDetails()) {
      this.editForm.patchValue({
        name: details?.name
      })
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
    !this.selectedFile() ? this.updateDetails() :
    this.artistStore.uploadImage(this.selectedFile(), this.entityType()).then(res => {
      console.log(res);
      if(res?.detail) {
        this.snack.error(res.detail || 'Internal server error');
        return;
      }
      this.updateDetails(res?.path)
    });
  }
  
  updateDetails(imagePath?: any) {
    if(!this.editForm.invalid) {
      let reqBody: any = this.entityType() === ENTITY_TYPE.artist ? {
        ...this.entityDetails(),
        name: this.editForm.get('name')?.value,
        artForm: this.editForm.get('artForm')?.value
      } : {
        ...this.entityDetails(),
        name: this.editForm.get('name')?.value,
        profession: this.editForm.get('profession')?.value,
        contact_no: this.editForm.get('contact_no')?.value,
        address: this.editForm.get('address')?.value
      }
      if(imagePath) {
        reqBody.profile = imagePath
      }
      let promise: Promise<any> = this.entityType() === ENTITY_TYPE.artist ? this.artistStore.updateArtist(String(this.entityDetails()?._id), reqBody) : this.userStore.updateUser(String(this.entityDetails()?._id), reqBody);
      promise.then(res => {
        if(res?.data && !res?.error) {
          this.snack.success("Profile updated successfully.")
          this.dialogRef.close(res);
        }else {
          this.snack.error(res.error || 'Error while updating profile')
        }
      })
    }
  }
}
