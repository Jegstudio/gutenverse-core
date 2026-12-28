import { __ } from '@wordpress/i18n';
import { SelectControl, SizeControl } from 'gutenverse-core/controls';

export const displayPanel = (props) => {
    const {
        elementId,
        displayType
    } = props;

    return [
        {
            id: 'displayType',
            label: __('Display Type', '--gctd--'),
            component: SelectControl,
            options: [
                {
                    value: 'block',
                    label: __('Block', '--gctd--')
                },
                {
                    value: 'flex',
                    label: __('Flex', '--gctd--')
                },
                {
                    value: 'inline',
                    label: __('Inline', '--gctd--')
                },
                {
                    value: 'inline-block',
                    label: __('Inline Block', '--gctd--')
                },
                {
                    value: 'grid',
                    label: __('Grid', '--gctd--')
                },
                {
                    value: 'none',
                    label: __('None', '--gctd--')
                },
            ],
        },
        {
            id: 'displayWidth',
            label: __('Custom Width', '--gctd--'),
            show: !!displayType && ['block', 'flex', 'grid'].includes(displayType),
            component: SizeControl,
            allowDeviceControl: true,
            units: {
                px: {
                    text: 'px',
                    min: 1,
                    max: 1000,
                    step: 1,
                    unit: 'px',
                },
                ['%']: {
                    text: '%',
                    min: 1,
                    max: 100,
                    step: 1,
                    unit: '%',
                },
                vw: {
                    text: 'vw',
                    min: 1,
                    max: 100,
                    step: 1,
                    unit: 'vw',
                },
            },
            liveStyle: [
                {
                    'type': 'unitPoint',
                    'id': 'displayWidth',
                    'responsive': true,
                    'selector': `.editor-styles-wrapper .is-root-container .${elementId}.guten-element.guten-wrap-helper`,
                    'properties': [
                        {
                            'name': 'width',
                            'valueType': 'direct',
                            'important': true
                        }
                    ],
                }
            ]
        },
        {
            id: 'displayHeight',
            label: __('Custom Height', '--gctd--'),
            show: !!displayType && ['block', 'flex', 'inline-block', 'grid'].includes(displayType),
            component: SizeControl,
            allowDeviceControl: true,
            units: {
                px: {
                    text: 'px',
                    min: 1,
                    max: 1000,
                    step: 1,
                    unit: 'px',
                },
                ['%']: {
                    text: '%',
                    min: 1,
                    max: 100,
                    step: 1,
                    unit: '%',
                },
                vh: {
                    text: 'vh',
                    min: 1,
                    max: 100,
                    step: 1,
                    unit: 'vh',
                },
            },
            liveStyle: [
                {
                    'type': 'unitPoint',
                    'id': 'displayHeight',
                    'selector': `.editor-styles-wrapper .is-root-container .${elementId}.guten-element.guten-wrap-helper`,
                    'responsive': true,
                    'properties': [
                        {
                            'name': 'height',
                            'valueType': 'direct',
                        }
                    ],
                }
            ]
        },
        {
            id: 'innerWrapWidth',
            label: __('Inner Wrap Width', '--gctd--'),
            component: SelectControl,
            allowDeviceControl: true,
            options: [
                {
                    label: 'Full-Width',
                    value: '100%'
                },
                {
                    label: __('Auto', '--gctd--'),
                    value: 'auto'
                },
                {
                    label: __('Inherit', '--gctd--'),
                    value: 'inherit'
                }
            ],
        },
        {
            id: 'horizontalAlign',
            label: __('Horizontal Align', '--gctd--'),
            component: SelectControl,
            show: !!displayType && ['flex', 'grid'].includes(displayType),
            allowDeviceControl: true,
            options: [
                {
                    label: __('Default', '--gctd--'),
                    value: 'default'
                },
                {
                    label: __('Start', '--gctd--'),
                    value: 'flex-start'
                },
                {
                    label: __('Center', '--gctd--'),
                    value: 'center'
                },
                {
                    label: __('End', '--gctd--'),
                    value: 'flex-end'
                },
                {
                    label: __('Space Between', '--gctd--'),
                    value: 'space-between'
                },
                {
                    label: __('Space Around', '--gctd--'),
                    value: 'space-around'
                },
                {
                    label: __('Space Evenly', '--gctd--'),
                    value: 'space-evenly'
                },
            ],
        },
        {
            id: 'verticalAlign',
            label: __('Vertical Align', '--gctd--'),
            component: SelectControl,
            show: !!displayType && ['flex', 'grid'].includes(displayType),
            allowDeviceControl: true,
            options: [
                {
                    label: __('Default', '--gctd--'),
                    value: 'default'
                },
                {
                    label: __('Top', '--gctd--'),
                    value: 'flex-start'
                },
                {
                    label: __('Middle', '--gctd--'),
                    value: 'center'
                },
                {
                    label: __('Bottom', '--gctd--'),
                    value: 'flex-end'
                },
                {
                    label: __('Space Between', '--gctd--'),
                    value: 'space-between'
                },
                {
                    label: __('Space Around', '--gctd--'),
                    value: 'space-around'
                },
                {
                    label: __('Space Evenly', '--gctd--'),
                    value: 'space-evenly'
                },
            ],
        },
        {
            id: 'displayOverflow',
            label: __('Display Overflow', '--gctd--'),
            component: SelectControl,
            options: [
                {
                    value: 'inherit',
                    label: __('Default', '--gctd--')
                },
                {
                    value: 'hidden',
                    label: __('Hidden', '--gctd--')
                },
                {
                    value: 'visible',
                    label: __('Visible', '--gctd--')
                },
                {
                    value: 'scroll',
                    label: __('Scroll', '--gctd--')
                },
                {
                    value: 'auto',
                    label: __('Auto', '--gctd--')
                },
            ],
        },
    ];
};