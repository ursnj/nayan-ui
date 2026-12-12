'use client';

import { createElement, useContext, useRef, useState } from 'react';
import { NPress } from './NPress';
import type { NPressProps } from './press';
import { ComponentThemeContext } from './theme/contexts';
import type { ComponentControlProps } from './types';

export type NToggleButtonProps = ComponentControlProps<boolean>;

export function NToggleButton({
  children,
  label,
  text,
  checked,
  enabled,
  isSelected,
  value,
  defaultValue,
  defaultChecked,
  defaultSelected,
  onChange,
  onValueChange,
  onSelectedChange,
  variant,
  isOutline,
  size,
  disabled,
  isDisabled,
  isLoading,
  className = '',
  style,
  ...props
}: NToggleButtonProps) {
  const [localValue, setLocalValue] = useState(defaultValue ?? defaultChecked ?? defaultSelected ?? false);
  const latestLocalValue = useRef(localValue);
  const defaults = useContext(ComponentThemeContext)?.components?.NToggleButton;
  const controlled = checked ?? enabled ?? isSelected ?? value;
  const pressed = controlled ?? localValue;
  const blocked = Boolean(disabled || isDisabled || isLoading);
  const outline = isOutline || variant === 'outline';
  const ghost = variant === 'ghost';
  const active = outline || ghost
    ? 'border-accent/40 bg-accent/15 text-accent'
    : 'border-accent bg-accent text-accent-foreground';
  const inactive = ghost
    ? 'border-transparent bg-transparent text-foreground hover:bg-default'
    : `border-border ${outline ? 'bg-transparent' : 'bg-surface-secondary'} text-foreground hover:bg-default`;
  const sizing = size === 'sm' || size === 'small'
    ? 'min-h-8 px-2.5 py-1.5 text-xs'
    : size === 'lg' || size === 'large'
      ? 'min-h-12 px-4 py-2.5 text-base'
      : 'min-h-10 px-3 py-2 text-sm';

  return createElement(NPress, {
    ...props,
    role: props.role as NPressProps['role'],
    accessibilityRole: props.accessibilityRole as NPressProps['accessibilityRole'],
    pointerEvents: props.pointerEvents as NPressProps['pointerEvents'],
    tabIndex: props.tabIndex as NPressProps['tabIndex'],
    type: 'button',
    disabled: blocked,
    'aria-pressed': pressed,
    accessibilityState: { selected: pressed, disabled: blocked },
    className: `inline-flex min-w-0 self-start flex-row items-center justify-center gap-2 rounded-lg border font-semibold ${sizing} ${pressed ? active : inactive} disabled:opacity-60 ${defaults?.className ?? ''} ${className}`,
    style: defaults?.style ? [defaults.style, style] : style,
    onPress: () => {
      const next = !(controlled ?? latestLocalValue.current);
      if (controlled === undefined) {
        latestLocalValue.current = next;
        setLocalValue(next);
      }
      (onChange ?? onValueChange ?? onSelectedChange)?.(next);
    }
  }, children ?? label ?? text ?? props.title ?? props.name);
}
