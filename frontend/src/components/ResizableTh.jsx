export default function ResizableTh({
  colKey,
  className = '',
  resizable = true,
  activeKey,
  onStartResize,
  onResetColumn,
  children
}) {
  const isActive = activeKey === colKey;

  return (
    <th className={`relative select-none text-center ${className}`}>
      <div>{children}</div>
      {resizable && (
        <div
          role="separator"
          aria-orientation="vertical"
          title="Drag to resize column (double-click to reset)"
          onPointerDown={(e) => onStartResize(colKey, e)}
          onDoubleClick={() => onResetColumn?.(colKey)}
          className="absolute top-0 right-0 h-full w-2.5 cursor-col-resize touch-none flex items-center justify-end group"
        >
          <span
            className={`transition-all ${
              isActive
                ? 'w-0.5 h-full bg-sky-500'
                : 'w-px h-4 bg-slate-300 opacity-70 group-hover:w-0.5 group-hover:h-full group-hover:bg-sky-500 group-hover:opacity-100'
            }`}
          />
        </div>
      )}
    </th>
  );
}
