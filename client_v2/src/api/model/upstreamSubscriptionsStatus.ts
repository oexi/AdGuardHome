import type { UpstreamSubscription } from './upstreamSubscription';

export interface UpstreamSubscriptionsStatus {
    enabled: boolean;
    /** Auto-update interval in hours, 0 means disabled. */
    interval: number;
    subscriptions: UpstreamSubscription[];
}
