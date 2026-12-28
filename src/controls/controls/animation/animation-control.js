
import { useInstanceId } from '@wordpress/compose';
import { __ } from '@wordpress/i18n';
import { NumberControl, SelectControl } from 'gutenverse-core/controls';
import { applyFilters } from '@wordpress/hooks';

const animationOption = ({ id, value, onValueChange }) => {
    return <div id={id}>
        <SelectControl
            label={__('Animation Entrance', '--gctd--')}
            value={value.type}
            allowDeviceControl={true}
            onValueChange={type => onValueChange({ ...value, type })}
            options={[
                {
                    label: __('None', '--gctd--'),
                    value: 'none'
                },
                {
                    label: __('Fade In', '--gctd--'),
                    value: 'fadeIn'
                },
                {
                    label: __('Fade In Left', '--gctd--'),
                    value: 'fadeInLeft'
                },
                {
                    label: __('Fade In Down', '--gctd--'),
                    value: 'fadeInDown'
                },
                {
                    label: __('Fade In Right', '--gctd--'),
                    value: 'fadeInRight'
                },
                {
                    label: __('Fade In Up', '--gctd--'),
                    value: 'fadeInUp'
                },
                {
                    label: __('Slide in Left', '--gctd--'),
                    value: 'slideInLeft'
                },
                {
                    label: __('Slide in Down', '--gctd--'),
                    value: 'slideInDown'
                },
                {
                    label: __('Slide in Right', '--gctd--'),
                    value: 'slideInRight'
                },
                {
                    label: __('Slide in Up', '--gctd--'),
                    value: 'slideInUp'
                },
                {
                    label: __('Zoom In', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('zoomInLeft', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Zoom In Down', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Zoom In Right', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Zoom In Up', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Bounce In ', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Bounce In Left', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Bounce In Down', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Bounce In Right', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Bounce In Up', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Rotate In ', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Rotate In Down Left', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Rotate In Down Right', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Rotate In Up Left', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Rotate In Up Right', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Bounce', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Flash', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Pulse', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Rubber Band', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Shake', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Head Shake', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Swing', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Tada', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Wobble', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Jello', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Light Speed In', '--gctd--'),
                    value: '-',
                    pro: true
                },
                {
                    label: __('Roll In', '--gctd--'),
                    value: '-',
                    pro: true
                },
                // {
                //     label: __('More Options', '--gctd--'),
                //     value: 'more',
                //     pro: true
                // },
            ]}
        />
        <SelectControl
            label={__('Duration', '--gctd--')}
            value={value.duration}
            onValueChange={duration => onValueChange({ ...value, duration })}
            options={[
                {
                    label: __('Normal', '--gctd--'),
                    value: 'normal'
                },
                {
                    label: __('Slow', '--gctd--'),
                    value: 'slow'
                },
                {
                    label: __('Fast', '--gctd--'),
                    value: 'fast'
                },
            ]}
        />
        <NumberControl
            label={__('Delay (ms)', '--gctd--')}
            description={__('Input in miliseconds (ms). Later will be converted into second (s)', '--gctd--')}
            value={value.delay}
            min={100}
            max={5000}
            step={1}
            onValueChange={delay => onValueChange({ ...value, delay })}
        />
    </div>;
};

const AnimationControl = (props) => {
    const {
        value = {},
        onValueChange,
    } = props;

    const id = useInstanceId(AnimationControl, 'inspector-animation-control');
    const parameter = {
        id,
        value,
        onValueChange,
    };

    return applyFilters(
        'gutenverse.animation.options',
        animationOption(parameter),
        parameter
    );
};

export default AnimationControl;