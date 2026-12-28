import { AlertControl, RangeControl, SwitchControl } from 'gutenverse-core/controls';
import { __ } from '@wordpress/i18n';

export const blurPanel = (props) => {
    const {
        elementId,
        switcher,
        setSwitcher
    } = props;

    return [
        {
            id: 'blur-notice',
            component: AlertControl,
            children: <>
                <span>{__('This option will blur background and anything behind this element', '--gctd--')}</span>
            </>
        },
        {
            id: '__blurHover',
            component: SwitchControl,
            options: [
                {
                    value: 'normal',
                    label: __('Normal', '--gctd--')
                },
                {
                    value: 'hover',
                    label: __('Hover', '--gctd--')
                }
            ],
            onChange: ({ __blurHover }) => setSwitcher({ ...switcher, state: __blurHover })
        },
        {
            id: 'blur',
            label: __('Blur', '--gctd--'),
            show: !switcher.state || switcher.state === 'normal',
            component: RangeControl,
            min: 0,
            max: 100,
            allowDeviceControl: true,
            liveStyle: [
                {
                    'type': 'plain',
                    'id': 'blur',
                    'responsive': true,
                    'selector': `.guten-column.${elementId} .sticky-wrapper .guten-column-wrapper:before`,
                    'properties': [
                        {
                            'name': '-webkit-backdrop-filter',
                            'valueType': 'pattern',
                            'pattern': 'blur({value}px)',
                            'patternValues': {
                                'value': {
                                    'type': 'direct',
                                },
                            }
                        },
                        {
                            'name': 'backdrop-filter',
                            'valueType': 'pattern',
                            'pattern': 'blur({value}px)',
                            'patternValues': {
                                'value': {
                                    'type': 'direct',
                                },
                            }
                        }
                    ],
                }
            ]
        },
        {
            id: 'blurHover',
            label: __('Blur Hover', '--gctd--'),
            show: switcher.state === 'hover',
            component: RangeControl,
            min: 0,
            max: 100,
            allowDeviceControl: true,
            liveStyle: [
                {
                    'type': 'plain',
                    'id': 'blur',
                    'responsive': true,
                    'selector': `.guten-column.${elementId} .sticky-wrapper .guten-column-wrapper:hover::before`,
                    'properties': [
                        {
                            'name': '-webkit-backdrop-filter',
                            'valueType': 'pattern',
                            'pattern': 'blur({value}px)',
                            'patternValues': {
                                'value': {
                                    'type': 'direct',
                                },
                            }
                        },
                        {
                            'name': 'backdrop-filter',
                            'valueType': 'pattern',
                            'pattern': 'blur({value}px)',
                            'patternValues': {
                                'value': {
                                    'type': 'direct',
                                },
                            }
                        }
                    ],
                }
            ]
        }
    ];
};