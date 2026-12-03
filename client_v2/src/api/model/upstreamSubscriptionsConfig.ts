export interface UpstreamSubscriptionsConfig {
    enabled?: boolean;
    /**
     * @minimum 0
     * @maximum 8760
     */
    interval?: number;
}
