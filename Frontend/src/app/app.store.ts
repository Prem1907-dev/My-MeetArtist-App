import { inject, Injectable, signal } from "@angular/core";
import { ArtistStore } from "./stores/artist.store";
import { UserStore } from "./stores/user.store";
import { ConnectionStore } from "./stores/connection.store";
import { EventStore } from "./stores/event.store";
import { EventPassRequestStore } from "./stores/event-pass-requests.store";

@Injectable({
  providedIn: 'root'
})
export class AppStore {

  private artistStore = inject(ArtistStore);
  private userStore = inject(UserStore);
  private connectionStore = inject(ConnectionStore);
  private eventStore = inject(EventStore);
  private eventPassStore = inject(EventPassRequestStore);
  
  artistStoreReset(): void {
    this.artistStore.reset();
  }

  connectionStoreReset(): void {
    this.connectionStore.reset();
  }

  userStoreReset(): void {
    this.userStore.reset();
  }

  eventStoreReset(): void {
    this.eventStore.reset();
  }

  eventPassStoreReset(role: string): void {
    this.eventPassStore.reset(role);
  }

}