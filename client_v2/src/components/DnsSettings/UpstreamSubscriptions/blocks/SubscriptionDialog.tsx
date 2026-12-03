import { createEffect, createSignal, type Accessor } from 'solid-js';

import intl from 'panel/common/intl';
import { ConfigDialog } from 'panel/common/ui/ConfigDialog';
import { Input } from 'panel/common/controls/Input';
import { Textarea } from 'panel/common/controls/Textarea';
import { validateRequiredValue, validateUpstreams } from 'panel/helpers/validators';
import theme from 'panel/lib/theme';
import type { UpstreamSubscription } from 'panel/api/model/upstreamSubscription';
import {
    addUpstreamSubscription,
    editUpstreamSubscription,
    upstreamSubscriptionsState as state,
} from 'panel/stores/upstreamSubscriptions';

const R_HTTP_URL = /^https?:\/\/[^\s/]+/i;

type SubscriptionDialogProps = {
    open: Accessor<boolean>;
    onClose: () => void;
    /** The subscription to edit; a new one is added when undefined. */
    subscription?: UpstreamSubscription;
};

const splitUpstreams = (text: string) =>
    text
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'));

export const SubscriptionDialog = (props: SubscriptionDialogProps) => {
    const [name, setName] = createSignal('');
    const [url, setUrl] = createSignal('');
    const [upstreams, setUpstreams] = createSignal('');
    const [urlError, setUrlError] = createSignal('');
    const [upstreamsError, setUpstreamsError] = createSignal('');

    createEffect(() => {
        if (props.open()) {
            const sub = props.subscription;
            setName(sub?.name ?? '');
            setUrl(sub?.url ?? '');
            setUpstreams(sub?.upstreams?.join('\n') ?? '');
            setUrlError('');
            setUpstreamsError('');
        }
    });

    const validateUrl = () => {
        const value = url().trim();
        const err =
            validateRequiredValue(value) ||
            (R_HTTP_URL.test(value) ? '' : intl.getMessage('upstream_subscription_url_error'));
        setUrlError(err || '');

        return !err;
    };

    const validateUpstreamsField = () => {
        const value = upstreams();
        const err = value ? validateUpstreams(value) : '';
        setUpstreamsError(err || '');

        return !err;
    };

    const onSubmit = async () => {
        const urlValid = validateUrl();
        const upstreamsValid = validateUpstreamsField();
        if (!urlValid || !upstreamsValid) {
            return;
        }

        const data = {
            name: name().trim(),
            url: url().trim(),
            upstreams: splitUpstreams(upstreams()),
        };

        const sub = props.subscription;
        const ok = sub
            ? await editUpstreamSubscription(sub.id, { ...data, enabled: sub.enabled })
            : await addUpstreamSubscription({ ...data, enabled: true });
        if (ok) {
            props.onClose();
        }
    };

    return (
        <ConfigDialog
            open={props.open()}
            title={
                props.subscription
                    ? intl.getMessage('upstream_subscription_edit')
                    : intl.getMessage('upstream_subscription_add')
            }
            description={intl.getMessage('upstream_subscription_dialog_desc')}
            onClose={props.onClose}
            onSubmit={onSubmit}
            processing={state.processingUpdate}
            buttonText={props.subscription ? intl.getMessage('save') : intl.getMessage('add')}
        >
            <div class={theme.form.input}>
                <Input
                    type="text"
                    id="upstream_subscription_name"
                    name="name"
                    label={intl.getMessage('name_label')}
                    placeholder={intl.getMessage('upstream_subscription_name_placeholder')}
                    value={name()}
                    onChange={(e) => setName(e.target.value)}
                    size="large"
                    onCard
                />
            </div>

            <div class={theme.form.input}>
                <Input
                    type="text"
                    id="upstream_subscription_url"
                    name="url"
                    label={intl.getMessage('url_label')}
                    placeholder="https://example.org/upstreams.txt"
                    value={url()}
                    onChange={(e) => setUrl(e.target.value)}
                    onBlur={validateUrl}
                    errorMessage={urlError()}
                    size="large"
                    onCard
                />
            </div>

            <div class={theme.form.input}>
                <Textarea
                    id="upstream_subscription_upstreams"
                    label={intl.getMessage('upstream_subscription_upstreams_label')}
                    placeholder={intl.getMessage('upstream_subscription_upstreams_placeholder')}
                    value={upstreams()}
                    onChange={(e) => setUpstreams(e.target.value)}
                    onBlur={validateUpstreamsField}
                    errorMessage={upstreamsError()}
                    size="medium"
                    highlightComments
                    onCard
                />
            </div>
        </ConfigDialog>
    );
};
