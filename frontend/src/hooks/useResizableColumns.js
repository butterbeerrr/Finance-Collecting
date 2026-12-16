import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const DEFAULT_MIN = 70;
const DEFAULT_MAX = 700;

const clamp = (val, min, max) => Math.min(max, Math.max(min, Math.round(val)));

const buildDefaults = (columns) => {
  const map = {};
  columns.forEach((col) => {
    map[col.key] = col.defaultWidth;
  });
  return map;
};

const readStoredWidths = (storageKey, columns) => {
  const defaults = buildDefaults(columns);
  try {
    const raw = localStorage.getItem(`financedesk_table_cols_${storageKey}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;

    const merged = { ...defaults };
    columns.forEach((col) => {
      const val = Number(parsed[col.key]);
      if (Number.isFinite(val)) {
        merged[col.key] = clamp(
          val,
          col.minWidth ?? DEFAULT_MIN,
          col.maxWidth ?? DEFAULT_MAX
        );
      }
    });
    return merged;
  } catch {
    return defaults;
  }
};

const writeStoredWidths = (storageKey, widths) => {
  try {
    localStorage.setItem(`financedesk_table_cols_${storageKey}`, JSON.stringify(widths));
  } catch {
    // Ignore storage errors in restricted contexts
  }
};

const clearStoredWidths = (storageKey) => {
  try {
    localStorage.removeItem(`financedesk_table_cols_${storageKey}`);
  } catch {
    // Ignore storage errors in restricted contexts
  }
};

export default function useResizableColumns(storageKey, columns) {
  const [widths, setWidths] = useState(() => readStoredWidths(storageKey, columns));
  const [activeKey, setActiveKey] = useState(null);
  const latestWidthsRef = useRef(widths);
  const cleanupRef = useRef(null);

  useEffect(() => {
    latestWidthsRef.current = widths;
  }, [widths]);

  useEffect(() => {
    return () => {
      if (cleanupRef.current) cleanupRef.current();
    };
  }, []);

  const colMeta = useMemo(() => {
    const map = {};
    columns.forEach((c) => {
      map[c.key] = c;
    });
    return map;
  }, [columns]);

  const totalWidth = useMemo(
    () => columns.reduce((sum, col) => sum + (widths[col.key] ?? col.defaultWidth), 0),
    [columns, widths]
  );

  const hasCustomWidths = useMemo(
    () => columns.some((col) => widths[col.key] !== col.defaultWidth),
    [columns, widths]
  );

  const startResize = useCallback(
    (key, e) => {
      e.preventDefault();
      e.stopPropagation();

      const meta = colMeta[key];
      if (!meta) return;

      const minWidth = meta.minWidth ?? DEFAULT_MIN;
      const maxWidth = meta.maxWidth ?? DEFAULT_MAX;
      const thEl = e.currentTarget.closest('th');
      const startWidth = thEl
        ? thEl.getBoundingClientRect().width
        : latestWidthsRef.current[key] ?? meta.defaultWidth;
      const startX = e.clientX;

      setActiveKey(key);
      const prevCursor = document.body.style.cursor;
      const prevUserSelect = document.body.style.userSelect;
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';

      const onMove = (moveEvt) => {
        const nextWidth = clamp(startWidth + (moveEvt.clientX - startX), minWidth, maxWidth);
        setWidths((prev) => {
          const updated = { ...prev, [key]: nextWidth };
          latestWidthsRef.current = updated;
          return updated;
        });
      };

      const stopResize = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', stopResize);
        window.removeEventListener('pointercancel', stopResize);
        document.body.style.cursor = prevCursor;
        document.body.style.userSelect = prevUserSelect;
        cleanupRef.current = null;
        setActiveKey(null);
        writeStoredWidths(storageKey, latestWidthsRef.current);
      };

      cleanupRef.current = stopResize;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', stopResize);
      window.addEventListener('pointercancel', stopResize);
    },
    [colMeta, storageKey]
  );

  const resetColumn = useCallback(
    (key) => {
      const meta = colMeta[key];
      if (!meta) return;
      setWidths((prev) => {
        const updated = { ...prev, [key]: meta.defaultWidth };
        latestWidthsRef.current = updated;
        writeStoredWidths(storageKey, updated);
        return updated;
      });
    },
    [colMeta, storageKey]
  );

  const resetAll = useCallback(() => {
    const defaults = buildDefaults(columns);
    latestWidthsRef.current = defaults;
    setWidths(defaults);
    clearStoredWidths(storageKey);
  }, [columns, storageKey]);

  return {
    widths,
    activeKey,
    totalWidth,
    hasCustomWidths,
    startResize,
    resetColumn,
    resetAll
  };
}
