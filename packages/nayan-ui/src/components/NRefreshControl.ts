'use client';

export interface NRefreshControlProps {
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Theme token or color of the refresh ring. Defaults to accent. */
  tintColor?: string;
}

/** Declarative refresh configuration consumed by NList/NScrollView; the gesture belongs to Rust. */
export const NRefreshControl = (_props: NRefreshControlProps) => null;
