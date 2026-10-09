import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SnackBarComponent } from './snack-bar/snack-bar.component';

@Injectable({
  providedIn: 'root'
})
export class SnackBarService {

  constructor(private snackBar: MatSnackBar) { }

  open(message: string, type: 'success' | 'error' | 'warning' | 'info') {

    this.snackBar.openFromComponent(SnackBarComponent, {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      data: {
        message,
        type
      },
      panelClass: [`snackbar-${type}`]
    });
  }

  success(message: string) {
    this.open(message, 'success');
  }

  error(message: string) {
    this.open(message, 'error');
  }

  warning(message: string) {
    this.open(message, 'warning');
  }

  info(message: string) {
    this.open(message, 'info');
  }
}
