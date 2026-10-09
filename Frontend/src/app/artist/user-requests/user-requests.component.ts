import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-user-requests',
  standalone: true,
  imports: [],
  templateUrl: './user-requests.component.html',
  styleUrl: './user-requests.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserRequestsComponent {

}
