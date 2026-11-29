import React, { useCallback, useState } from 'react';

interface ResizeHandleProps {
  direction: 'horizontal' | 'vertical';
  onDrag: (deltaPx: number) => void;
  onReset?: () => void;
  title?: string;
}

/**
 * Smooth draggable panel splitter handle (horizontal = left/right resize, vertical = up/down resize).
 * Double-click resets the panel size to its default proportion.
 */
export const ResizeHandle: React.FC<ResizeHandleProps> = ({
  direction,
  onDrag,
  onReset,
  title,
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      setIsDragging(true);
      let lastX = e.clientX;
      let lastY = e.clientY;

      document.body.style.cursor =
        direction === 'horizontal' ? 'col-resize' : 'row-resize';
      document.body.style.userSelect = 'none';

      const onPointerMove = (ev: PointerEvent) => {
        const delta =
          direction === 'horizontal' ? ev.clientX - lastX : ev.clientY - lastY;
        lastX = ev.clientX;
        lastY = ev.clientY;
        if (delta !== 0) onDrag(delta);
      };

      const onPointerUp = () => {
        setIsDragging(false);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    },
    [direction, onDrag]
  );

  if (direction === 'horizontal') {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        onPointerDown={handlePointerDown}
        onDoubleClick={onReset}
        title={
          title ?? 'Kéo qua trái/phải để chỉnh kích thước (nhấp đúp để đặt lại)'
        }
        className={`group relative z-20 flex w-2 shrink-0 cursor-col-resize items-center justify-center transition-colors ${
          isDragging
            ? 'bg-[#006B68]/25'
            : 'bg-[#E3F0EE] hover:bg-[#006B68]/20'
        }`}
      >
        <div
          className={`h-10 w-1 rounded-full transition-colors ${
            isDragging
              ? 'bg-[#006B68]'
              : 'bg-[#9DC6C2] group-hover:bg-[#006B68]'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      onPointerDown={handlePointerDown}
      onDoubleClick={onReset}
      title={
        title ?? 'Kéo lên/xuống để chỉnh kích thước (nhấp đúp để đặt lại)'
      }
      className={`group relative z-20 flex h-2 w-full shrink-0 cursor-row-resize items-center justify-center transition-colors ${
        isDragging
          ? 'bg-[#006B68]/25'
          : 'bg-[#E3F0EE] hover:bg-[#006B68]/20'
      }`}
    >
      <div
        className={`h-1 w-12 rounded-full transition-colors ${
          isDragging
            ? 'bg-[#006B68]'
            : 'bg-[#9DC6C2] group-hover:bg-[#006B68]'
        }`}
      />
    </div>
  );
};
