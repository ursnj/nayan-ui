import { cn } from '@/design/classNames';
import {
  NButton,
  NInput,
  NPress,
  NSelect,
  NSlider,
  NTextarea,
  NText,
  NToast,
  NView,
  type NButtonProps,
  type ComponentInputProps,
  type ComponentOption
} from 'nayan-ui/components';
import {
  useEffect, useId, useRef,
  type ComponentPropsWithRef, type ReactNode
} from 'react';
import { X } from './editorIcons';

export const EDITOR_PANEL = 'overflow-hidden rounded-2xl border border-border bg-surface';

export const showToast = (message: string, title?: string) => NToast.show({ message, title });

export function EditorButton({
  className,
  isOutline,
  disabled,
  children,
  onClick,
  ...props
}: NButtonProps) {
  return (
    <NButton
      {...props}
      type={props.type ?? 'button'}
      disabled={disabled}
      onPress={onClick}
      className={cn(
        'inline-flex h-9 flex-row items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50',
        isOutline ? 'border border-default bg-transparent text-foreground hover:bg-default' : 'bg-accent text-accent-foreground hover:brightness-95',
        className
      )}
    >
      {children}
    </NButton>
  );
}
export function EditorToggleButton({
  isSelected,
  disabled,
  className,
  onChange,
  children,
  ghost = false,
  ...props
}: {
  isSelected?: boolean;
  disabled?: boolean;
  className?: string;
  onChange?: (value: boolean) => void;
  children: ReactNode;
  ghost?: boolean;
  'aria-label'?: string;
  title?: string;
}) {
  return (
    <NPress
      {...props}
      aria-pressed={isSelected}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50',
        isSelected ? 'bg-accent text-accent-foreground' : ghost ? 'hover:bg-default' : 'bg-default',
        className
      )}
      onPress={() => onChange?.(!isSelected)}
    >
      {children}
    </NPress>
  );
}

export const DialogSize = { SM: 'sm', MD: 'md' } as const;
type DialogSize = (typeof DialogSize)[keyof typeof DialogSize];

export function EditorDialog({
  isOpen,
  onClose,
  title,
  size = 'md',
  children,
  className,
  contentClassName,
  headerClassName,
  titleClassName
}: {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  size?: DialogSize;
  children?: ReactNode;
  className?: string;
  contentClassName?: string;
  headerClassName?: string;
  titleClassName?: string;
}) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (isOpen && dialog && !dialog.open) dialog.showModal();
    else if (!isOpen && dialog?.open) dialog.close();
  }, [isOpen]);
  return (
    <NView tag="dialog"
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={cn(
        'm-auto max-h-[90dvh] w-[calc(100%-2rem)] rounded-xl border border-default bg-overlay text-foreground shadow-xl backdrop:bg-black/50',
        { sm: 'max-w-md', md: 'max-w-xl' }[size],
        className
      )}
    >
      {isOpen && (
        <>
          <NView tag="header" className={cn('flex items-center justify-between gap-3 border-b border-default p-4', headerClassName)}>
            <NText tag="h2" id={id} className={cn('font-semibold', titleClassName)}>
              {title}
            </NText>
            <EditorButton isOutline aria-label="Close dialog" onClick={onClose}>
              <X className="h-4 w-4" />
            </EditorButton>
          </NView>
          <NView tag="div" className={cn('p-4', contentClassName)}>{children}</NView>
        </>
      )}
    </NView>
  );
}

export function EditorConfirmAlert({
  isOpen,
  onClose,
  onResult,
  title = 'Confirm',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel'
}: {
  isOpen: boolean;
  onClose: () => void;
  onResult: (value: boolean) => void;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
}) {
  const answer = (value: boolean) => {
    onResult(value);
    onClose();
  };
  return (
    <EditorDialog isOpen={isOpen} onClose={() => answer(false)} title={title} size="sm">
      <NText tag="p">{message}</NText>
      <NView tag="div" className="mt-4 flex justify-end gap-2">
        <EditorButton isOutline onClick={() => answer(false)}>
          {cancelText}
        </EditorButton>
        <EditorButton onClick={() => answer(true)}>{confirmText}</EditorButton>
      </NView>
    </EditorDialog>
  );
}

type FieldFrame = {
  label?: ReactNode;
  labelClassName?: string;
  wrapperClassName?: string;
  error?: ReactNode;
  helperText?: ReactNode;
  isRequired?: boolean;
  isReadOnly?: boolean;
};
const field =
  'block h-9 w-full min-w-0 rounded-lg border border-default bg-field-background px-3 py-2 text-sm text-field-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50';

function Frame({ id, label, labelClassName, wrapperClassName, error, helperText, children }: FieldFrame & { id: string; children: ReactNode }) {
  return (
    <NView className={cn('min-w-0', wrapperClassName)}>
      {label && (
        <NView tag="label" htmlFor={id} className={cn('mb-1 block text-sm font-medium', labelClassName)}>
          {label}
        </NView>
      )}
      {children}
      {(error || helperText) && (
        <NText id={`${id}-description`} className={cn('mt-1 block text-xs', error ? 'text-danger' : 'text-muted')}>
          {error ?? helperText}
        </NText>
      )}
    </NView>
  );
}

export function EditorInput({
  id,
  label,
  labelClassName,
  wrapperClassName,
  inputClassName,
  className,
  error,
  helperText,
  isRequired,
  isReadOnly,
  ...props
}: FieldFrame & ComponentPropsWithRef<'input'> & { inputClassName?: string }) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <Frame id={inputId} {...{ label, labelClassName, wrapperClassName: cn(className, wrapperClassName), error, helperText }}>
      <NInput
        {...(props as ComponentInputProps)}
        id={inputId}
        required={isRequired ?? props.required}
        readOnly={isReadOnly ?? props.readOnly}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={error || helperText ? `${inputId}-description` : props['aria-describedby']}
        className={cn(field, inputClassName)}
      />
    </Frame>
  );
}

export function EditorTextarea({
  id,
  label,
  labelClassName,
  wrapperClassName,
  textareaClassName,
  className,
  error,
  helperText,
  isRequired,
  isReadOnly,
  ...props
}: FieldFrame & ComponentPropsWithRef<'textarea'> & { textareaClassName?: string }) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <Frame id={inputId} {...{ label, labelClassName, wrapperClassName: cn(className, wrapperClassName), error, helperText }}>
      <NTextarea
        {...(props as ComponentInputProps)}
        id={inputId}
        required={isRequired ?? props.required}
        readOnly={isReadOnly ?? props.readOnly}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={error || helperText ? `${inputId}-description` : props['aria-describedby']}
        className={cn(field, 'h-auto min-h-20', textareaClassName)}
      />
    </Frame>
  );
}
export function EditorSelect<Option extends ComponentOption = ComponentOption>({
  label,
  options,
  items,
  value,
  onChange,
  onChangeOptions,
  className,
  labelClassName,
  selectClassName,
  inputId,
  ...props
}: {
  label?: string;
  options?: Option[];
  items?: Option[];
  value: Option | null;
  onChange?: (value: Option | null) => void;
  onChangeOptions?: (value: Option | null) => void;
  className?: string;
  labelClassName?: string;
  selectClassName?: string;
  inputId?: string;
  placeholder?: string;
  disabled?: boolean;
  isLoading?: boolean;
  isSearchable?: boolean;
  isClearable?: boolean;
  name?: string;
  'aria-label'?: string;
}) {
  const generated = useId();
  const id = inputId ?? generated;
  return (
    <Frame id={id} label={label} labelClassName={labelClassName} wrapperClassName={className}>
      <NSelect<Option>
        {...props}
        id={id}
        label={label}
        options={options ?? items ?? []}
        value={value?.value ?? null}
        onChangeOptions={onChangeOptions ?? onChange}
        className={cn(field, selectClassName)}
      />
    </Frame>
  );
}
export function EditorSlider({
  id,
  label,
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  onChange,
  showOutput,
  output,
  className,
  sliderClassName,
  labelClassName,
  ...props
}: {
  id?: string;
  label?: ReactNode;
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onChange?: (value: number) => void;
  showOutput?: boolean;
  output?: (value: number) => ReactNode;
  className?: string;
  sliderClassName?: string;
  labelClassName?: string;
  orientation?: string;
  'aria-label'?: string;
}) {
  const generated = useId();
  const inputId = id ?? generated;
  const current = value ?? defaultValue ?? min;
  return (
    <Frame id={inputId} label={label} labelClassName={labelClassName} wrapperClassName={className}>
      <NSlider
        aria-label={props['aria-label'] ?? (typeof label === 'string' ? label : 'Value')}
        id={inputId}
        min={min}
        max={max}
        step={step}
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        onValueChange={onChange}
        className={cn('w-full min-w-0 accent-accent', sliderClassName)}
      />
      {showOutput && (
        <NView tag="output" htmlFor={inputId} className="text-xs text-muted">
          {output?.(current) ?? current}
        </NView>
      )}
    </Frame>
  );
}
