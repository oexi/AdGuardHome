import { createStore } from 'solid-js/store';
import { untrack } from 'solid-js';

import {
    upstreamSubscriptionsAdd,
    upstreamSubscriptionsConfig,
    upstreamSubscriptionsRefresh,
    upstreamSubscriptionsRemove,
    upstreamSubscriptionsSet,
    upstreamSubscriptionsStatus,
} from 'panel/api/generated';
import type { UpstreamSubscription } from 'panel/api/model/upstreamSubscription';
import type { UpstreamSubscriptionData } from 'panel/api/model/upstreamSubscriptionData';
import type { UpstreamSubscriptionsConfig } from 'panel/api/model/upstreamSubscriptionsConfig';
import intl from 'panel/common/intl';
import { addErrorToast, addSuccessToast } from './toasts';

type UpstreamSubscriptionsState = {
    initialized: boolean;
    processing: boolean;
    processingUpdate: boolean;
    processingRefresh: boolean;
    enabled: boolean;
    interval: number;
    subscriptions: UpstreamSubscription[];
};

const [state, setState] = createStore<UpstreamSubscriptionsState>({
    initialized: false,
    processing: false,
    processingUpdate: false,
    processingRefresh: false,
    enabled: true,
    interval: 24,
    subscriptions: [],
});

export const upstreamSubscriptionsState = untrack(() => state);

export const getUpstreamSubscriptions = async () => {
    setState('processing', true);
    try {
        const data = await upstreamSubscriptionsStatus();
        setState({
            enabled: data.enabled,
            interval: data.interval,
            subscriptions: data.subscriptions || [],
        });
    } catch (error) {
        addErrorToast({ error });
    } finally {
        // Also mark a failed request as initialized so the loader cannot get
        // stuck.
        setState({ processing: false, initialized: true });
    }
};

/**
 * Runs a modifying request and reloads the subscriptions afterwards.  Returns
 * true on success.
 */
const modify = async (request: () => Promise<unknown>, successMessage?: string) => {
    setState('processingUpdate', true);
    try {
        await request();
        if (successMessage) {
            addSuccessToast(successMessage);
        }

        await getUpstreamSubscriptions();

        return true;
    } catch (error) {
        addErrorToast({ error });

        return false;
    } finally {
        setState('processingUpdate', false);
    }
};

export const setUpstreamSubscriptionsConfig = (config: UpstreamSubscriptionsConfig) =>
    modify(() => upstreamSubscriptionsConfig(config));

export const toggleUpstreamSubscriptions = () =>
    setUpstreamSubscriptionsConfig({ enabled: !state.enabled });

export const addUpstreamSubscription = (data: UpstreamSubscriptionData) =>
    modify(
        () => upstreamSubscriptionsAdd(data),
        intl.getMessage('upstream_subscription_added', { value: data.name || data.url }),
    );

export const editUpstreamSubscription = (id: number, data: UpstreamSubscriptionData) =>
    modify(() => upstreamSubscriptionsSet({ id, data }));

export const toggleUpstreamSubscription = (sub: UpstreamSubscription) =>
    editUpstreamSubscription(sub.id, {
        name: sub.name,
        url: sub.url,
        upstreams: sub.upstreams,
        enabled: !sub.enabled,
    });

export const removeUpstreamSubscription = (sub: UpstreamSubscription) =>
    modify(
        () => upstreamSubscriptionsRemove({ id: sub.id }),
        intl.getMessage('upstream_subscription_removed', { value: sub.name || sub.url }),
    );

export const refreshUpstreamSubscriptions = async (id?: number) => {
    setState('processingRefresh', true);
    try {
        const resp = await upstreamSubscriptionsRefresh(id ? { id } : {});
        const errors = resp?.errors ?? [];
        const updated = resp?.updated ?? 0;
        if (errors.length > 0) {
            addErrorToast({ error: errors.join('\n') });
        }

        if (updated > 0) {
            addSuccessToast(intl.getPlural('list_updated', updated));
        } else if (errors.length === 0) {
            addSuccessToast(intl.getMessage('all_lists_up_to_date_toast'));
        }

        await getUpstreamSubscriptions();
    } catch (error) {
        addErrorToast({ error });
    } finally {
        setState('processingRefresh', false);
    }
};
