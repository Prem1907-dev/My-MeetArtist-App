import { patchState, signalStore, withMethods, withState } from "@ngrx/signals";
import { Artist, Events } from "../models/artist";
import { inject } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { HttpErrorResponse } from "@angular/common/http";
import { AuthService } from "../services/auth.service";
import { EventsService } from "../services/events.service";

export interface EventStae {
    events: Events[],
    loading: boolean
}

export interface ResponseState {
    data: any,
    error: string | null
}

const initialEventState:EventStae = {
    events: [],
    loading: false
}

export const EventStore = signalStore(
    { providedIn: 'root' },
    withState<EventStae>(initialEventState),

    withMethods((store, eventService = inject(EventsService), authService = inject(AuthService)) => {
        return {
            reset: (): void => {
                patchState(store, initialEventState)
            },

            loadEvents: async (artistId: string): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const events = await firstValueFrom(
                        eventService.getEventList(artistId)
                    )
                    patchState(store, {
                        events,
                        loading: false
                    })
                    authService.stopLoading();
                    return {
                        data: events,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    authService.startLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },

            addEvent: async (event: Events, artistId: string): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.stopLoading();
                try {
                    const saved = await firstValueFrom(
                        eventService.createNewEvent(event, artistId)
                    );
                    patchState(store, { events: initialEventState.events, loading: false });
                    authService.stopLoading();
                    return {
                        data: saved._id ? saved : null,
                        error: null
                    }
                } catch (err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },

            updateEvent: async (id: string, artistId: string, eventData: Events): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const saved = await firstValueFrom(
                        eventService.updatEventDetails(id, artistId, eventData)
                    );
                    patchState(store, { events: initialEventState.events, loading: false });
                    authService.stopLoading();
                    return {
                        data: saved.isUpdated ? saved.data : null,
                        error: null
                    }
                } catch (err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },

            deleteEvent: async (id: string, artistId: string): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const saved = await firstValueFrom(
                        eventService.deleteArtistEvent(id, artistId)
                    );
                    patchState(store, { events: initialEventState.events, loading: false });
                    authService.stopLoading();
                    return {
                        data: saved.isDeleted ? saved.Message : null,
                        error: null
                    }
                } catch (err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },
            getAllEvents: async (): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const events = await firstValueFrom(
                        eventService.getAllEvents()
                    );
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: events,
                        error: null
                    }
                } catch (err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            }
        }
    })
)

function getErrorMsg(err: any) {
    return err instanceof HttpErrorResponse ? err?.error : 'Something went wrong';
}

