import { __ } from '@wordpress/i18n';
import { select } from '@wordpress/data';
import isEmpty from 'lodash/isEmpty';
import { getInheritValue } from 'gutenverse-core/util/style-generator';
import { SelectControl, SizeControl, NumberControl, SVGRadioControl, HeadingControl } from 'gutenverse-core/controls';
import { deviceStyleValue, handleAlignV, handleUnitPoint } from 'gutenverse-core/styling';
import { checkIsParent, flexAlignItem } from 'gutenverse-core/helper';
import { IconOrderDot, IconOrderEnd, IconOrderStart, IconSizeDot, IconSizeGrow, IconSizeInitial, IconSizeShrink } from 'gutenverse-core/icons';

/**
 * 
 * @param {object} props Block props.
 * @param {boolean} isBlockContainer Check if this block is the Container block or not.
 * @returns {Array}
 */
export const positioningPanel = (props, isBlockContainer = false) => {
    const {
        clientId,
        elementId,
        positioningType,
        positioningWidth,
        positioningLocation,
        selector,
        deviceType,
        context,
        options = [
            {
                value: 'default',
                label: __('Default', '--gctd--')
            },
            {
                value: 'full',
                label: __('Full Width (100%)', '--gctd--')
            },
            {
                value: 'inline',
                label: __('Inline (auto)', '--gctd--')
            },
            {
                value: 'custom',
                label: __('Custom', '--gctd--')
            }
        ],
        inBlock = true,
        flexOrder = {},
        flexSize = {},
    } = props;


    const setPositioning = (value, width = false) => {
        switch (value) {
            case 'full':
                return 'width: 100%!important;';
            case 'inline':
                return `width: auto!important; display: ${inBlock ? 'inline-block' : 'inline-flex'}!important;`;
            case 'custom':
                return `${handleUnitPoint(width, 'width', true)} display: ${inBlock ? 'inline-block' : 'inline-flex'}!important;`;
        }
    };

    const blockName = select('core/block-editor').getBlockName(clientId);
    const checkSelector = !isEmpty(selector) ? selector : `.${elementId}.guten-element`;
    const customSelector = blockName !== 'gutenverse/section' ? checkSelector : `.section-wrapper[data-id="${elementId?.split('-')[1]}"]`;
    const localPositioningType = getInheritValue(positioningType, deviceType, 'default');

    // Flex Item Logic
    const isOrderCustom = flexOrder[deviceType] === 'custom';
    const isSizeCustom = flexSize[deviceType] === 'custom';

    // Parent Check
    const isParentContainer = checkIsParent(clientId, 'gutenverse/container');
    const flexDirection = context['gutenverse/flexDirection'];
    const parentFlexDirection = flexDirection ? getInheritValue(flexDirection, deviceType, 'column') : 'column';

    return [
        {
            id: 'positioningType',
            label: __('Width', '--gctd--'),
            component: SelectControl,
            allowDeviceControl: true,
            options: options,
            style: [
                {
                    selector: customSelector,
                    allowRender: value => value && ['full', 'inline'].includes(deviceStyleValue(deviceType, value)),
                    render: value => setPositioning(value)
                },
                {
                    selector: customSelector,
                    updateID: 'positioningWidth-style-0',
                    allowRender: value => value && !isEmpty(positioningWidth) && deviceStyleValue(deviceType, positioningWidth) && deviceStyleValue(deviceType, value) === 'custom',
                    render: value => setPositioning(value, deviceStyleValue(deviceType, positioningWidth))
                }
            ]
        },
        {
            id: 'positioningWidth',
            label: __('Custom Width', '--gctd--'),
            show: localPositioningType === 'custom',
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
            style: [
                {
                    selector: customSelector,
                    allowRender: () => positioningType && deviceStyleValue(deviceType, positioningType) === 'custom',
                    render: value => setPositioning(deviceStyleValue(deviceType, positioningType), value)
                }
            ],
            liveStyle: [
                {
                    'type': 'positioning',
                    'id': 'positioningWidth',
                    'selector': `.${elementId}.guten-element`,
                    'skipDeviceType': 'first',
                    'attributeType': 'width',
                    'multiAttr': {
                        'positioningWidth': positioningWidth,
                        'positioningType': positioningType,
                        'inBlock': inBlock
                    }
                }
            ]
        },
        {
            id: 'positioningAlign',
            label: __('Align', '--gctd--'),
            show: !['fixed', 'absolute'].includes(positioningLocation) && !isParentContainer && !isBlockContainer,
            component: SelectControl,
            allowDeviceControl: true,
            options: [
                {
                    value: 'flex-start',
                    label: __('Top', '--gctd--')
                },
                {
                    value: 'center',
                    label: __('Center', '--gctd--')
                },
                {
                    value: 'flex-end',
                    label: __('Bottom', '--gctd--')
                },
            ],
            style: [
                {
                    selector: customSelector,
                    render: value => `align-self: ${value};`
                },
                {
                    selector: customSelector,
                    render: value => `vertical-align: ${handleAlignV(value)};`
                }
            ]
        },
        {
            id: 'positioningLocation',
            label: __('Location', '--gctd--'),
            component: SelectControl,
            options: [
                {
                    value: 'default',
                    label: __('Default', '--gctd--')
                },
                {
                    value: 'fixed',
                    label: __('Fixed', '--gctd--')
                },
                {
                    value: 'absolute',
                    label: __('Absolute', '--gctd--')
                },
            ],
            style: [
                {
                    selector: customSelector,
                    allowRender: value => value && positioningLocation !== 'default',
                    render: value => `position: ${value};`
                }
            ]
        },
        {
            id: 'positioningLeft',
            label: __('Left Orientation', '--gctd--'),
            show: ['fixed', 'absolute'].includes(positioningLocation),
            component: SizeControl,
            allowDeviceControl: true,
            units: {
                px: {
                    text: 'px',
                    min: -1000,
                    max: 1000,
                    step: 1,
                    unit: 'px',
                },
                ['%']: {
                    text: '%',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: '%',
                },
                vw: {
                    text: 'vw',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: 'vw',
                },
                vh: {
                    text: 'vw',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: 'vw',
                },
            },
            style: [
                {
                    selector: customSelector,
                    allowRender: () => positioningLocation && positioningLocation !== 'default',
                    render: value => handleUnitPoint(value, 'left')
                },
            ],
            liveStyle: [
                {
                    'type': 'positioning',
                    'id': 'positioningLeft',
                    'properties': [
                        {
                            'name': 'left',
                            'valueType': 'direct'
                        }
                    ],
                    'responsive': true,
                    'selector': `.${elementId}.guten-element`,
                    'attributeType': 'custom',
                }
            ]
        },
        {
            id: 'positioningRight',
            label: __('Right Orientation', '--gctd--'),
            show: ['fixed', 'absolute'].includes(positioningLocation),
            component: SizeControl,
            allowDeviceControl: true,
            units: {
                px: {
                    text: 'px',
                    min: -1000,
                    max: 1000,
                    step: 1,
                    unit: 'px',
                },
                ['%']: {
                    text: '%',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: '%',
                },
                vw: {
                    text: 'vw',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: 'vw',
                },
                vh: {
                    text: 'vw',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: 'vw',
                },
            },
            style: [
                {
                    selector: customSelector,
                    allowRender: () => positioningLocation && positioningLocation !== 'default',
                    render: value => handleUnitPoint(value, 'right')
                },
            ],
            liveStyle: [
                {
                    'type': 'positioning',
                    'id': 'positioningRight',
                    'properties': [
                        {
                            'name': 'right',
                            'valueType': 'direct'
                        }
                    ],
                    'responsive': true,
                    'selector': `.${elementId}.guten-element`,
                    'attributeType': 'custom',
                }
            ]
        },
        {
            id: 'positioningTop',
            label: __('Top Orientation', '--gctd--'),
            show: ['fixed', 'absolute'].includes(positioningLocation),
            component: SizeControl,
            allowDeviceControl: true,
            units: {
                px: {
                    text: 'px',
                    min: -1000,
                    max: 1000,
                    step: 1,
                    unit: 'px',
                },
                ['%']: {
                    text: '%',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: '%',
                },
                vw: {
                    text: 'vw',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: 'vw',
                },
                vh: {
                    text: 'vw',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: 'vw',
                },
            },
            style: [
                {
                    selector: customSelector,
                    allowRender: () => positioningLocation && positioningLocation !== 'default',
                    render: value => handleUnitPoint(value, 'top'),
                },
            ],
            liveStyle: [
                {
                    'type': 'positioning',
                    'id': 'positioningTop',
                    'properties': [
                        {
                            'name': 'top',
                            'valueType': 'direct'
                        }
                    ],
                    'responsive': true,
                    'selector': `.${elementId}.guten-element`,
                    'attributeType': 'custom',
                }
            ]
        },
        {
            id: 'positioningBottom',
            label: __('Bottom Orientation', '--gctd--'),
            show: ['fixed', 'absolute'].includes(positioningLocation),
            component: SizeControl,
            allowDeviceControl: true,
            units: {
                px: {
                    text: 'px',
                    min: -1000,
                    max: 1000,
                    step: 1,
                    unit: 'px',
                },
                ['%']: {
                    text: '%',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: '%',
                },
                vw: {
                    text: 'vw',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: 'vw',
                },
                vh: {
                    text: 'vw',
                    min: -200,
                    max: 200,
                    step: 1,
                    unit: 'vw',
                },
            },
            style: [
                {
                    selector: customSelector,
                    allowRender: () => positioningLocation && positioningLocation !== 'default',
                    render: value => handleUnitPoint(value, 'bottom'),
                },
            ],
            liveStyle: [
                {
                    'type': 'positioning',
                    'id': 'positioningBottom',
                    'properties': [
                        {
                            'name': 'bottom',
                            'valueType': 'direct'
                        }
                    ],
                    'responsive': true,
                    'selector': `.${elementId}.guten-element`,
                    'attributeType': 'custom',
                }
            ]
        },
        {
            id: 'itemsHeading',
            component: HeadingControl,
            label: __('Flex Item', '--gctd--'),
            show: isParentContainer || isBlockContainer,
        },
        {
            id: 'flexAlignSelf',
            label: __('Align Self', '--gctd--'),
            component: SVGRadioControl,
            allowDeviceControl: true,
            options: flexAlignItem(parentFlexDirection),
            show: isParentContainer || isBlockContainer,
        },
        {
            id: 'flexOrder',
            label: __('Order', '--gctd--'),
            component: SVGRadioControl,
            show: isParentContainer || isBlockContainer,
            allowDeviceControl: true,
            options: [
                {
                    tooltips: __('Start', '--gctd--'),
                    value: 'start',
                    svg: <IconOrderStart />
                },
                {
                    tooltips: __('End', '--gctd--'),
                    value: 'end',
                    svg: <IconOrderEnd />
                },
                {
                    tooltips: __('Custom', '--gctd--'),
                    value: 'custom',
                    svg: <IconOrderDot />
                },
            ]
        },
        {
            id: 'flexCustomOrder',
            label: __('Custom Order', '--gctd--'),
            allowDeviceControl: true,
            component: NumberControl,
            show: isOrderCustom && (isParentContainer || isBlockContainer),
            step: 1
        },
        {
            id: 'flexSize',
            label: __('Size', '--gctd--'),
            component: SVGRadioControl,
            allowDeviceControl: true,
            show: isParentContainer || isBlockContainer,
            options: [
                {
                    tooltips: __('None', '--gctd--'),
                    value: 'none',
                    svg: <IconSizeInitial />
                },
                {
                    tooltips: __('Grow', '--gctd--'),
                    value: 'grow',
                    svg: <IconSizeGrow />
                },
                {
                    tooltips: __('Shrink', '--gctd--'),
                    value: 'shrink',
                    svg: <IconSizeShrink />
                },
                {
                    tooltips: __('Custom', '--gctd--'),
                    value: 'custom',
                    svg: <IconSizeDot />
                },
            ]
        },
        {
            id: 'flexSizeGrow',
            label: __('Flex Grow', '--gctd--'),
            allowDeviceControl: true,
            component: NumberControl,
            show: isSizeCustom && (isParentContainer || isBlockContainer),
            min: 0,
            step: 1
        },
        {
            id: 'flexSizeShrink',
            label: __('Flex Shrink', '--gctd--'),
            allowDeviceControl: true,
            component: NumberControl,
            show: isSizeCustom && (isParentContainer || isBlockContainer),
            min: 0,
            step: 1
        },
    ];
};