import { patchState, signalStore, withMethods, withState } from "@ngrx/signals"
import { inject } from "@angular/core"
import { AuthService } from "../services/auth.service"
import { firstValueFrom } from "rxjs"
import { HttpErrorResponse } from "@angular/common/http"
import { EventPassRequestService } from "../services/event-pass-request.service"

export interface PassRequestState {
    currentStatus: string,
    currentPending: any,
    currentApproved: any,
    currentRejected: any,
    pendingLoaded: boolean,
    approvedLoaded: boolean,
    rejectedLoaded: boolean,

    userPassRequests: any,
    loading: boolean
}

export interface ResponseState {
    data: any,
    error: any
}

const initialPassRequestState: PassRequestState = {
    currentStatus: '',
    currentPending: null,
    currentApproved: null,
    currentRejected: null,
    pendingLoaded: false,
    approvedLoaded: false,
    rejectedLoaded: false,

    userPassRequests: null,
    loading: false
};

export const EventPassRequestStore = signalStore(
    { providedIn: 'root' },
    withState<PassRequestState>(initialPassRequestState),
    withMethods((store, eventPassRequestService = inject(EventPassRequestService), authService = inject(AuthService)) => {
        return {
            reset: (role: string): void => {
                if(role === "artist") {
                    patchState(store, {
                        currentStatus: initialPassRequestState.currentStatus,
                        currentPending: initialPassRequestState.currentPending,
                        currentApproved: initialPassRequestState.currentApproved,
                        currentRejected: initialPassRequestState.currentRejected,
                        pendingLoaded: initialPassRequestState.pendingLoaded,
                        approvedLoaded: initialPassRequestState.approvedLoaded,
                        rejectedLoaded: initialPassRequestState.rejectedLoaded,
                    })
                }else{
                    patchState(store, {
                        userPassRequests: initialPassRequestState.userPassRequests
                    })
                }
            },

            loadArtistRequestsForEventPass: async (artistId: any, status: string): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const response:any = await firstValueFrom(
                        eventPassRequestService.getArtistRequestsForEventPass(artistId, status)
                    )
                    patchState(store, {
                        currentStatus: status,
                        loading: false
                    })
                    if(status === 'pending') {
                        patchState(store, {
                            currentPending: response,
                            pendingLoaded: true
                        })
                    }else if(status === 'approved') {
                        patchState(store, {
                            currentApproved: response,
                            approvedLoaded: true
                        })
                    }else if(status === 'rejected') {
                        patchState(store, {
                            currentRejected: response,
                            rejectedLoaded: true
                        })
                    }
                    authService.stopLoading();
                    return {
                        data: response,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },

            decideRequestStatus: async (requestId: any, artistId: any, decision: 'approved' | 'rejected'): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const response:any = await firstValueFrom(
                        eventPassRequestService.decideRequest(requestId, artistId, decision)
                    )
                    patchState(store, {
                        currentStatus: initialPassRequestState.currentStatus,
                        currentPending: initialPassRequestState.currentPending,
                        currentApproved: initialPassRequestState.currentApproved,
                        currentRejected: initialPassRequestState.currentRejected,
                        pendingLoaded: initialPassRequestState.pendingLoaded,
                        approvedLoaded: initialPassRequestState.approvedLoaded,
                        rejectedLoaded: initialPassRequestState.rejectedLoaded,
                        loading: false
                    })
                    authService.stopLoading();
                    return {
                        data: response,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },

            getUserRequests: async (userId: any): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const response:any = await firstValueFrom(
                        eventPassRequestService.getMyRequests(userId)
                    ) 
                    patchState(store, {
                        userPassRequests: response,
                        loading: false
                    })
                    authService.stopLoading();
                    return {
                        data: response,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },

            requestPass: async (userId: any, eventId: any): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const response:any = await firstValueFrom(
                        eventPassRequestService.requestPass(userId, eventId)
                    ) 
                    patchState(store, {
                        userPassRequests: initialPassRequestState.userPassRequests,
                        loading: false
                    })
                    authService.stopLoading();
                    return {
                        data: response,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },

            downloadPassAsPDF: async (requestId: any, userId: any): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const response:any = await firstValueFrom(
                        eventPassRequestService.downloadPass(requestId, userId)
                    ) 
                    patchState(store, {
                        userPassRequests: initialPassRequestState.userPassRequests,
                        loading: false
                    })
                    authService.stopLoading();
                    return {
                        data: response,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },
        }
    })
)

function getErrorMsg(err: any) {
    return err instanceof HttpErrorResponse ? err?.error : 'Something went wrong';
}