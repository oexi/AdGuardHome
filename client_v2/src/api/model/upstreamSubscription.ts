/**
 * Subscription to a remote list of upstream DNS servers.
 */
export interface UpstreamSubscription {
    id: number;
    name: string;
    url: string;
    enabled: boolean;
    /** If not empty, the upstreams for all the domains of the list.  Required for plain domain lists. */
    upstreams: string[];
    rules_count: number;
    /** Number of the skipped invalid lines. */
    invalid_count: number;
    last_updated?: string;
    /** Error of the last update, if any. */
    last_error?: string;
}
