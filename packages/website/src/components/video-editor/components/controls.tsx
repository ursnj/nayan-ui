import { NEmptyState, NInput, NPress, NText, NTooltip, NView } from 'nayan-ui/components';
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  EditorInput,
  EditorSelect,
  EditorSlider,
  EditorTextarea,
  EditorToggleButton,
} from "./editorControls";
import { cn } from "@/design/classNames";
import { ChevronDown, RotateCcw } from "./editorIcons";
import { clamp } from "../lib/utils";
import { useEditor } from "../store/editor";

interface SectionProps {
  title: string;
  icon?: React.ReactNode;
  onReset?: () => void;
  children: React.ReactNode;
}

export const Section = ({ title, icon, onReset, children }: SectionProps) => {
  const [open, setOpen] = useState(true);

  return (
    <NView tag="section" className="border-b border-border/60 last:border-b-0">
      <NView tag="div" className="flex items-center gap-1.5 px-3 py-2">
        <NPress
          type="button"
          onPress={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex flex-1 flex-row items-center gap-1.5 text-left"
        >
          <ChevronDown
            className={cn("h-3.5 w-3.5 text-muted transition-transform", !open && "-rotate-90")}
          />
          {icon}
          <NText tag="span" className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {title}
          </NText>
        </NPress>
        {onReset && (
          <IconButton label={`Reset ${title.toLowerCase()}`} onClick={onReset}>
            <RotateCcw className="h-3 w-3" />
          </IconButton>
        )}
      </NView>
      {open && <NView tag="div" className="px-3 pb-3">{children}</NView>}
    </NView>
  );
};

export const FieldRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <NView tag="div" className="mb-2 flex items-center justify-between gap-2">
    <NText tag="span" className="shrink-0 text-[11px] text-muted">{label}</NText>
    <NView tag="div" className="min-w-0 flex-1">{children}</NView>
  </NView>
);

export const EmptyState = ({
  icon,
  title,
  hint,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
}) => (
  <NEmptyState
    icon={icon}
    title={title}
    message={hint}
    className="gap-2! border-0! bg-transparent! px-6! py-12!"
    iconClassName="h-auto! w-auto! bg-transparent! text-muted/50"
    titleClassName="text-xs!"
    messageClassName="text-[11px]! leading-relaxed!"
  />
);

export function EditorTooltip({
  message,
  children,
  className,
}: {
  message: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!anchor) return;
    const hide = () => setAnchor(null);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [anchor]);

  return (
    <NView
      tag="span"
      className={cn("inline-flex", className)}
      onPointerEnter={(event) => setAnchor(event.currentTarget instanceof HTMLElement ? event.currentTarget : null)}
      onPointerLeave={() => setAnchor(null)}
      onPointerDown={() => setAnchor(null)}
      onFocus={(event) => {
        if (event.target instanceof HTMLElement && event.target.matches(":focus-visible") &&
          event.currentTarget instanceof HTMLElement) setAnchor(event.currentTarget);
      }}
      onBlur={() => setAnchor(null)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setAnchor(null);
      }}
    >
      {children}
      {anchor && <TooltipLabel anchor={anchor} message={message} />}
    </NView>
  );
}

function TooltipLabel({ anchor, message }: { anchor: HTMLElement; message: string }) {
  const rect = anchor.getBoundingClientRect();
  const top = rect.top < 48;
  const horizontal = rect.left + 280 > window.innerWidth
    ? { right: Math.max(8, window.innerWidth - rect.right) }
    : { left: Math.max(8, rect.left) };
  const container = anchor.closest("dialog") ?? document.fullscreenElement ?? document.body;

  return createPortal(
    <NTooltip
      tag="span"
      aria-hidden={true}
      className="pointer-events-none fixed z-[110] max-w-[272px] rounded-md border border-border bg-overlay px-2 py-1 text-xs text-foreground shadow-md"
      style={{
        ...horizontal,
        ...(top ? { top: rect.bottom + 4 } : { bottom: window.innerHeight - rect.top + 4 }),
      }}
    >
      {message}
    </NTooltip>,
    container,
  );
}

export const IconButton = ({
  label,
  onClick,
  active,
  disabled,
  danger,
  children,
  className,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  /** Tints the hover state for destructive actions. */
  danger?: boolean;
  children: React.ReactNode;
  className?: string;
}) => (
  <EditorTooltip message={label} className="shrink-0">
    <EditorToggleButton
      isSelected={active}
      disabled={disabled}
      ghost
      onChange={onClick}
      aria-label={label}
      className={cn(
        "h-7 w-7 shrink-0 flex-row px-0 py-0 [&_svg]:shrink-0",
        danger && "hover:bg-danger hover:text-danger-foreground",
        className,
      )}
    >
      {children}
    </EditorToggleButton>
  </EditorTooltip>
);

export const ToggleChip = ({
  active,
  onClick,
  disabled,
  label,
  children,
  className,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  label: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <EditorTooltip message={label} className={className}>
    <EditorToggleButton
      isSelected={active}
      disabled={disabled}
      onChange={onClick}
      aria-label={label}
      className="w-full min-w-0 flex-row px-2 py-1 text-[11px]"
    >
      {children}
    </EditorToggleButton>
  </EditorTooltip>
);

export const SegmentedControl = <T extends string>({
  value,
  options,
  onChange,
  disabled,
  framed = false,
  className,
}: {
  /** No segment is lit when the value is null — a mixed or empty selection. */
  value: T | null;
  options: { value: T; label: React.ReactNode; title: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
  framed?: boolean;
  className?: string;
}) => (
  <NView tag="div"
    className={cn("flex gap-0.5 rounded-md", framed && "bg-surface-secondary p-0.5", className)}
    role="group"
  >
    {options.map((option) => (
      <EditorTooltip key={option.value} message={option.title} className="min-w-0 flex-1">
        <EditorToggleButton
          isSelected={value === option.value}
          disabled={disabled}
          ghost
          onChange={() => onChange(option.value)}
          aria-label={option.title}
          className={cn("w-full min-w-0 flex-row px-0 py-0 [&_svg]:shrink-0", framed ? "h-6" : "h-7")}
        >
          {option.label}
        </EditorToggleButton>
      </EditorTooltip>
    ))}
  </NView>
);

const LABEL_CLASS = "text-[11px] text-muted";
const INPUT_CLASS = "h-[var(--field-height)] px-2 py-0 text-xs";

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  onChange: (value: number) => void;
  /** Double-clicking the readout resets to this. */
  resetTo?: number;
}

export const SliderField = ({
  label,
  value,
  min,
  max,
  step = 1,
  format,
  onChange,
  resetTo,
}: SliderFieldProps) => {
  const beginInteraction = useEditor((state) => state.beginInteraction);
  const endInteraction = useEditor((state) => state.endInteraction);

  const onPointerDown = useCallback(() => {
    beginInteraction();
    const finish = () => {
      endInteraction();
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }, [beginInteraction, endInteraction]);

  const display = format ? format(value) : String(Math.round(value * 100) / 100);

  return (
    <NView tag="div" className="mb-2" onPointerDown={onPointerDown}>
      <NView tag="div" className="mb-1 flex items-center gap-1.5">
        <NText tag="span" className="flex-1 truncate text-[11px] text-muted">{label}</NText>
        {resetTo === undefined ? (
          <NText tag="span" className="font-mono text-[11px] tabular-nums">{display}</NText>
        ) : (
          <NView tag="button"
            type="button"
            onDoubleClick={() => onChange(resetTo)}
            onClick={(event) => {
              if (event.detail === 0) onChange(resetTo);
            }}
            title="Double-click to reset"
            aria-label={`${label}: ${display}. Reset to default`}
            className="font-mono text-[11px] tabular-nums text-foreground"
          >
            {display}
          </NView>
        )}
      </NView>
      <EditorSlider
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={onChange}
        showOutput={false}
        className="mb-0"
        sliderClassName="block h-4"
        aria-label={label}
      />
    </NView>
  );
};

export const NumberField = ({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <EditorInput
      type="number"
      label={label}
      min={min}
      max={max}
      step={step}
      value={draft ?? String(value)}
      onChange={(event) => setDraft(event.currentTarget.value)}
      onBlur={(event) => {
        const next = event.currentTarget.valueAsNumber;
        if (draft !== null && Number.isFinite(next)) {
          const bounded = clamp(next, min ?? -Infinity, max ?? Infinity);
          if (bounded !== value) onChange(bounded);
        }
        setDraft(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape" && draft !== null) {
          event.preventDefault();
          setDraft(null);
        }
      }}
      labelClassName={LABEL_CLASS}
      inputClassName={INPUT_CLASS}
      wrapperClassName="mb-2"
    />
  );
};

export const TextField = ({
  label,
  value,
  placeholder,
  onChange,
  multiline,
}: {
  label?: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) =>
  multiline ? (
    <NView tag="div" data-clarity-mask="true">
      <EditorTextarea
        label={label}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mb-2"
        labelClassName={LABEL_CLASS}
        textareaClassName="min-h-20 px-2 py-1 text-xs"
      />
    </NView>
  ) : (
    <EditorInput
      label={label}
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      wrapperClassName="mb-2"
      labelClassName={LABEL_CLASS}
      inputClassName={INPUT_CLASS}
    />
  );

export const SelectField = <T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label?: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) => (
  <EditorSelect
    label={label}
    value={options.find((option) => option.value === value) ?? null}
    options={options}
    disabled={disabled}
    isSearchable={false}
    className="mb-2"
    labelClassName={LABEL_CLASS}
    selectClassName={INPUT_CLASS}
    onChange={(option) => option && onChange(option.value as T)}
  />
);

export const ColorField = ({
  label,
  value,
  onChange,
  allowAlpha,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allowAlpha?: boolean;
}) => {
  const [draft, setDraft] = useState<string | null>(null);
  const swatch = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(value) ? value.slice(0, 7)
    : /^#[0-9a-f]{3,4}$/i.test(value) ? `#${[...value.slice(1, 4)].map((digit) => digit.repeat(2)).join("")}`
    : "#000000";
  return (
    <NView tag="div" className="mb-2">
      <NText tag="span" className="mb-1 block text-[11px] text-muted">{label}</NText>
      <NView tag="div" className="flex items-center gap-1.5">
        <NInput
          type="color"
          value={swatch}
          onValueChange={onChange}
          aria-label={label}
          className="h-[var(--field-height)] w-9 shrink-0 cursor-pointer rounded border border-border bg-transparent p-0.5"
        />
        <EditorInput
          value={draft ?? value}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            const color = draft?.trim();
            if (color && color !== value && CSS.supports("color", color)) onChange(color);
            setDraft(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape" && draft !== null) {
              event.preventDefault();
              setDraft(null);
            }
          }}
          aria-label={`${label} value`}
          wrapperClassName="mb-0 flex-1 min-w-0"
          inputClassName={cn(INPUT_CLASS, "font-mono text-[11px]")}
        />
        {allowAlpha && (
          <EditorTooltip message="Set transparent">
            <NPress
              type="button"
              onPress={() => onChange("transparent")}
              aria-label="Set transparent"
              className={cn(
                "checkerboard [background-image:linear-gradient(45deg,_hsl(0_0%_50%_/_0.18)_25%,_transparent_25%),_linear-gradient(-45deg,_hsl(0_0%_50%_/_0.18)_25%,_transparent_25%),_linear-gradient(45deg,_transparent_75%,_hsl(0_0%_50%_/_0.18)_75%),_linear-gradient(-45deg,_transparent_75%,_hsl(0_0%_50%_/_0.18)_75%)] [background-size:16px_16px] [background-position:0_0,_0_8px,_8px_-8px,_-8px_0] h-[var(--field-height)] w-8 shrink-0 rounded border transition-colors",
                value === "transparent" ? "border-accent" : "border-border",
              )}
            />
          </EditorTooltip>
        )}
      </NView>
    </NView>
  );
};
