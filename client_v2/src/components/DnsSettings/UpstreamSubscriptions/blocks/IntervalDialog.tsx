import { createEffect, createMemo, createSignal, Show, type Accessor } from 'solid-js';

import intl from 'panel/common/intl';
import { ConfigDialog } from 'panel/common/ui/ConfigDialog';
import { Input } from 'panel/common/controls/Input';
import { Radio } from 'panel/common/controls/Radio';
import { validateBetween } from 'panel/helpers/validators';
import theme from 'panel/lib/theme';
import {
    setUpstreamSubscriptionsConfig,
    upstreamSubscriptionsState as state,
} from 'panel/stores/upstreamSubscriptions';

export const INTERVALS = {
    DISABLE: 0,
    HOURLY: 1,
    DAILY: 24,
    WEEKLY: 168,
    CUSTOM: -1,
} as const;

export const INTERVAL_RANGE = {
    MIN: 1,
    MAX: 8760,
} as const;

const PREDEFINED_INTERVALS: number[] = [
    INTERVALS.DISABLE,
    INTERVALS.HOURLY,
    INTERVALS.DAILY,
    INTERVALS.WEEKLY,
];

export const getIntervalTitle = (hours: number) => {
    switch (hours) {
        case INTERVALS.DISABLE:
            return intl.getMessage('update_filters_disable');
        case INTERVALS.HOURLY:
            return intl.getMessage('update_filters_interval_hourly');
        case INTERVALS.DAILY:
            return intl.getMessage('update_filters_interval_daily');
        case INTERVALS.WEEKLY:
            return intl.getMessage('update_filters_interval_weekly');
        case INTERVALS.CUSTOM:
            return intl.getMessage('upstream_subscriptions_interval_custom');
        default:
            return intl.getPlural('settings_hours', hours);
    }
};

type IntervalDialogProps = {
    open: Accessor<boolean>;
    onClose: () => void;
};

export const IntervalDialog = (props: IntervalDialogProps) => {
    const [selected, setSelected] = createSignal<number>(INTERVALS.DAILY);
    const [custom, setCustom] = createSignal<number>(NaN);
    const [customError, setCustomError] = createSignal('');

    createEffect(() => {
        if (props.open()) {
            const current = state.interval;
            const isCustom = !PREDEFINED_INTERVALS.includes(current);
            setSelected(isCustom ? INTERVALS.CUSTOM : current);
            setCustom(isCustom ? current : NaN);
            setCustomError('');
        }
    });

    const options = createMemo(() =>
        [...PREDEFINED_INTERVALS, INTERVALS.CUSTOM].map((v) => ({
            text: getIntervalTitle(v),
            value: v,
        })),
    );

    const validateCustom = () => {
        const value = custom();
        const err = Number.isNaN(value)
            ? intl.getMessage('form_error_required')
            : validateBetween(value, INTERVAL_RANGE.MIN, INTERVAL_RANGE.MAX, { integer: true });
        setCustomError(err || '');

        return !err;
    };

    const onSubmit = async () => {
        const isCustom = selected() === INTERVALS.CUSTOM;
        if (isCustom && !validateCustom()) {
            return;
        }

        const ok = await setUpstreamSubscriptionsConfig({
            interval: isCustom ? custom() : selected(),
        });
        if (ok) {
            props.onClose();
        }
    };

    return (
        <ConfigDialog
            open={props.open()}
            title={intl.getMessage('upstream_subscriptions_interval_title')}
            description={intl.getMessage('upstream_subscriptions_interval_desc')}
            onClose={props.onClose}
            onSubmit={onSubmit}
            processing={state.processingUpdate}
        >
            <Radio
                name="upstream_subscriptions_interval"
                value={selected()}
                options={options()}
                handleChange={(v: number) => setSelected(v)}
                inModal
            />

            <Show when={selected() === INTERVALS.CUSTOM}>
                <div class={theme.form.input}>
                    <Input
                        type="number"
                        id="upstream_subscriptions_custom_interval"
                        label={intl.getMessage('update_filters_custom_hours')}
                        placeholder={intl.getMessage('settings_rotation_placeholder')}
                        value={Number.isNaN(custom()) ? '' : custom()}
                        onChange={(e) =>
                            setCustom(e.target.value === '' ? NaN : Number(e.target.value))
                        }
                        onBlur={validateCustom}
                        errorMessage={customError()}
                        min={INTERVAL_RANGE.MIN}
                        max={INTERVAL_RANGE.MAX}
                        size="large"
                        onCard
                    />
                </div>
            </Show>
        </ConfigDialog>
    );
};
