import { Component, input, output } from '@angular/core';
import { User } from '../../models/user';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { EditProfileDialogComponent } from '../../artist/edit-profile-dialog/edit-profile-dialog.component';
import { ENTITY_TYPE } from '../../shared/entity_type';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-user-profile-info',
  standalone: true,
  imports: [MatListModule, MatIconModule, MatButtonModule, MatDialogModule],
  templateUrl: './user-profile-info.component.html',
  styleUrl: './user-profile-info.component.scss',
})
export class UserProfileInfoComponent {
  userDetails = input<User | null>(null);
  onUpdateUserDetails = output();

  constructor(public dialog: MatDialog) {}

  openEditProfileDialog() {
    this.dialog.open(EditProfileDialogComponent, {
      disableClose: true,
      data: { type: ENTITY_TYPE.user, entityDetails: this.userDetails() },
    }).afterClosed().subscribe({
      next: (res) => {
        if (res?.data) {
          this.onUpdateUserDetails.emit();
        }
      },
    });
  }
}
