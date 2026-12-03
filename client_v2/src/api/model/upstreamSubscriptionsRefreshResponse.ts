export interface UpstreamSubscriptionsRefreshResponse {
    /** Number of the subscriptions with changed contents. */
    updated: number;
    errors: string[];
}
