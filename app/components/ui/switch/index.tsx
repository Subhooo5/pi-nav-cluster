'use client';
import React from 'react';
import { Switch as RNSwitch } from 'react-native';
import { createSwitch } from '@gluestack-ui/core/switch/creator';
import { withStyleContext } from '@gluestack-ui/utils/nativewind-utils';

// UniWind: native Switch takes no className; colors come from trackColor/thumbColor props
const UISwitch = createSwitch({
  Root: withStyleContext(RNSwitch),
});

type ISwitchProps = React.ComponentProps<typeof UISwitch>;
const Switch = React.forwardRef<React.ComponentRef<typeof UISwitch>, ISwitchProps>(function Switch(props, ref) {
  return <UISwitch ref={ref} {...props} />;
});

Switch.displayName = 'Switch';
export { Switch };
