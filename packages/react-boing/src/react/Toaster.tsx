import { type CSSProperties, type FocusEvent, useEffect, useRef, useSyncExternalStore } from 'react';
import { bindToast } from '../core/bind.ts';
import { CLOSE_ICON, ICONS } from '../core/icons.ts';
import { toast } from '../core/store.ts';
import { injectStyles } from '../core/styles.ts';
import type { Position, Theme, ToastItem, ToastLabels } from '../core/types.ts';
import { holdToastKeys, isSticky } from '../core/vanilla.ts';

/** Props of the `<Toaster>` component. */
export interface ToasterProps {
  /** Anchor of the toasts; omitted keeps the store's value. */
  position?: Position;
  /** Color scheme; omitted keeps the store's value. */
  theme?: Theme;
  /** Label overrides for the region and the close button. */
  labels?: Partial<ToastLabels>;
  /** CSP nonce put on the injected style element. */
  nonce?: string;
}

/** Inline style object that also accepts custom properties. */
type VarStyle = CSSProperties & Record<`--${string}`, string | number>;

/** Reports whether the event target matches `:focus-visible` (false when unsupported). */
function isFocusVisible(target: EventTarget): boolean {
  if (!(target instanceof Element)) {
    return false;
  }
  try {
    return target.matches(':focus-visible');
  } catch {
    return false;
  }
}

/** Props of one rendered toast. */
interface SlotProps {
  item: ToastItem;
  index: number;
  labels: ToastLabels;
}

/** Renders one toast slot and binds its motion while mounted; returns the slot element. */
function Slot({ item, index, labels }: SlotProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { id } = item;

  useEffect(() => {
    const slot = ref.current;
    return slot ? bindToast(slot, id) : undefined;
  }, [id]);

  const tabIndex = item.phase === 'open' ? 0 : -1;
  const showTimer = (item.action !== undefined || item.secondary !== undefined) && item.duration > 0;
  const pillClass = item.className ? `boing ${item.className}` : 'boing';

  return (
    <div ref={ref} className="boing-slot" tabIndex={-1} style={{ '--boing-i': index } as VarStyle}>
      <div
        className={pillClass}
        data-phase={item.phase}
        data-type={item.type}
        style={{ '--boing-life': `${item.duration}ms` } as VarStyle}
      >
        {showTimer && <div key={`timer-${item.duration}`} className="boing-timer" />}
        {item.progress !== undefined && (
          <div className="boing-progress" style={{ '--pg': item.progress } as VarStyle} />
        )}
        <div className="boing-icon">
          {item.image !== undefined ? (
            <img key={item.image} className="boing-media" src={item.image} alt="" width={28} height={28} />
          ) : (
            <div key={item.type} className="boing-badge">
              <svg className="boing-svg" viewBox="0 0 24 24" width={22} height={22} aria-hidden="true">
                {ICONS[item.type].map((d, i) => (
                  <path key={i} d={d} pathLength={1} />
                ))}
              </svg>
            </div>
          )}
        </div>
        <div className="boing-body">
          <div className="boing-copy">
            <div className="boing-title">
              {item.title}
              {item.count > 1 && <span className="boing-count">{`×${item.count}`}</span>}
              {item.meta ? <span className="boing-meta">{item.meta}</span> : null}
            </div>
            {item.description ? <div className="boing-desc">{item.description}</div> : null}
          </div>
          {item.secondary && (
            <button
              type="button"
              className="boing-action boing-secondary"
              tabIndex={tabIndex}
              onClick={() => toast.act(id, 'secondary')}
            >
              {item.secondary.label}
            </button>
          )}
          {item.action && (
            <button type="button" className="boing-action" tabIndex={tabIndex} onClick={() => toast.act(id)}>
              {item.action.label}
            </button>
          )}
          {isSticky(item) && (
            <button
              type="button"
              className="boing-close"
              aria-label={labels.dismiss}
              tabIndex={tabIndex}
              onClick={() => toast.dismiss(id)}
            >
              <svg viewBox="0 0 24 24" width={12} height={12} aria-hidden="true">
                {CLOSE_ICON.map((d) => (
                  <path key={d} d={d} />
                ))}
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Renders the shared toast store: a labelled region with two live regions
 * and one spring-animated slot per toast. Returns the viewport element.
 */
export function Toaster({ position, theme, labels, nonce }: ToasterProps) {
  const state = useSyncExternalStore(toast.subscribe, toast.getState, toast.getState);
  const region = labels?.region;
  const dismiss = labels?.dismiss;

  useEffect(() => {
    injectStyles(document, nonce === undefined ? {} : { nonce });
  }, [nonce]);

  useEffect(() => {
    if (position !== undefined || theme !== undefined) {
      toast.configure({ position, theme });
    }
  }, [position, theme]);

  useEffect(() => {
    if (region !== undefined || dismiss !== undefined) {
      toast.configure({ labels: { region, dismiss } });
    }
  }, [region, dismiss]);

  useEffect(() => holdToastKeys(), []);

  const total = state.toasts.length;

  return (
    <div
      className="boing-viewport"
      role="region"
      aria-label={state.labels.region}
      data-position={state.position}
      data-theme={state.theme}
      onPointerEnter={() => toast.pause()}
      onPointerLeave={() => toast.resume()}
      onFocus={(e: FocusEvent) => {
        if (isFocusVisible(e.target)) {
          toast.pause();
        }
      }}
      onBlur={() => toast.resume()}
    >
      <div className="boing-sr" role="status">
        {state.status}
      </div>
      <div className="boing-sr" role="alert">
        {state.alert}
      </div>
      {state.toasts.map((item, i) => (
        <Slot key={item.id} item={item} index={total - 1 - i} labels={state.labels} />
      ))}
    </div>
  );
}
