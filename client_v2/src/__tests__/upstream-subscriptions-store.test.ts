import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
    upstreamSubscriptionsStatus: vi.fn(),
    upstreamSubscriptionsConfig: vi.fn(),
    upstreamSubscriptionsAdd: vi.fn(),
    upstreamSubscriptionsSet: vi.fn(),
    upstreamSubscriptionsRemove: vi.fn(),
    upstreamSubscriptionsRefresh: vi.fn(),
    addErrorToast: vi.fn(),
    addSuccessToast: vi.fn(),
}));

vi.mock('panel/api/generated', () => ({
    upstreamSubscriptionsStatus: mocks.upstreamSubscriptionsStatus,
    upstreamSubscriptionsConfig: mocks.upstreamSubscriptionsConfig,
    upstreamSubscriptionsAdd: mocks.upstreamSubscriptionsAdd,
    upstreamSubscriptionsSet: mocks.upstreamSubscriptionsSet,
    upstreamSubscriptionsRemove: mocks.upstreamSubscriptionsRemove,
    upstreamSubscriptionsRefresh: mocks.upstreamSubscriptionsRefresh,
}));
vi.mock('panel/stores/toasts', () => ({
    addErrorToast: mocks.addErrorToast,
    addSuccessToast: mocks.addSuccessToast,
}));
vi.mock('panel/common/intl', async () =>
    (await import('panel/__tests__/helpers/copy')).createIntlMock(),
);

import {
    addUpstreamSubscription,
    getUpstreamSubscriptions,
    refreshUpstreamSubscriptions,
    toggleUpstreamSubscription,
    toggleUpstreamSubscriptions,
    upstreamSubscriptionsState,
} from 'panel/stores/upstreamSubscriptions';
import { copy, copyPlural } from 'panel/__tests__/helpers/copy';
import { resetStore } from 'panel/__tests__/helpers/resetStore';

const subscription = {
    id: 1,
    name: 'Test list',
    url: 'https://example.org/upstreams.txt',
    enabled: true,
    upstreams: ['tls://1.1.1.1'],
    rules_count: 10,
    invalid_count: 0,
};

const status = {
    enabled: true,
    interval: 24,
    subscriptions: [subscription],
};

describe('upstream subscriptions store', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        resetStore(upstreamSubscriptionsState, {
            initialized: false,
            enabled: true,
            interval: 24,
            subscriptions: [],
        });
        mocks.upstreamSubscriptionsStatus.mockResolvedValue(status);
    });

    it('loads the status', async () => {
        await getUpstreamSubscriptions();

        expect(upstreamSubscriptionsState.initialized).toBe(true);
        expect(upstreamSubscriptionsState.subscriptions).toEqual([subscription]);
        expect(upstreamSubscriptionsState.interval).toBe(24);
    });

    it('marks initialized after a failed request so the loader cannot get stuck', async () => {
        mocks.upstreamSubscriptionsStatus.mockRejectedValue(new Error('network'));

        await getUpstreamSubscriptions();

        expect(upstreamSubscriptionsState.initialized).toBe(true);
        expect(mocks.addErrorToast).toHaveBeenCalled();
    });

    it('toggles the subscriptions globally', async () => {
        mocks.upstreamSubscriptionsConfig.mockResolvedValue('');

        await toggleUpstreamSubscriptions();

        expect(mocks.upstreamSubscriptionsConfig).toHaveBeenCalledWith({ enabled: false });
        expect(mocks.upstreamSubscriptionsStatus).toHaveBeenCalled();
    });

    it('sends the whole subscription when toggling it', async () => {
        mocks.upstreamSubscriptionsSet.mockResolvedValue('');

        await toggleUpstreamSubscription(subscription);

        expect(mocks.upstreamSubscriptionsSet).toHaveBeenCalledWith({
            id: 1,
            data: {
                name: 'Test list',
                url: 'https://example.org/upstreams.txt',
                upstreams: ['tls://1.1.1.1'],
                enabled: false,
            },
        });
    });

    it('reports a failed addition', async () => {
        mocks.upstreamSubscriptionsAdd.mockRejectedValue(new Error('bad list'));

        const ok = await addUpstreamSubscription({ url: subscription.url, upstreams: [] });

        expect(ok).toBe(false);
        expect(mocks.addErrorToast).toHaveBeenCalled();
        expect(mocks.addSuccessToast).not.toHaveBeenCalled();
    });

    it('refreshes a single subscription', async () => {
        mocks.upstreamSubscriptionsRefresh.mockResolvedValue({ updated: 1, errors: [] });

        await refreshUpstreamSubscriptions(1);

        expect(mocks.upstreamSubscriptionsRefresh).toHaveBeenCalledWith({ id: 1 });
        expect(mocks.addSuccessToast).toHaveBeenCalledWith(copyPlural('list_updated', 1));
    });

    it('refreshes all the subscriptions', async () => {
        mocks.upstreamSubscriptionsRefresh.mockResolvedValue({ updated: 0, errors: [] });

        await refreshUpstreamSubscriptions();

        expect(mocks.upstreamSubscriptionsRefresh).toHaveBeenCalledWith({});
        expect(mocks.addSuccessToast).toHaveBeenCalledWith(copy('all_lists_up_to_date_toast'));
    });

    it('reports the refresh errors instead of the up-to-date notice', async () => {
        mocks.upstreamSubscriptionsRefresh.mockResolvedValue({
            updated: 0,
            errors: ['download failed'],
        });

        await refreshUpstreamSubscriptions();

        expect(mocks.addErrorToast).toHaveBeenCalledWith({ error: 'download failed' });
        expect(mocks.addSuccessToast).not.toHaveBeenCalled();
    });
});
