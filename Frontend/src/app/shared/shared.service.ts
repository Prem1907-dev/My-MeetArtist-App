import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { SnackBarService } from './snack-bar.service';

@Injectable({
  providedIn: 'root'
})

export class SharedService {
  private apiURL = environment.apiURL;

  constructor(private snack: SnackBarService) {}

  getUploadedImagePath(imgPath: string) {
    const path = this.apiURL.replace('api', '');
    return path+imgPath;
  }
}
