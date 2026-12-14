import React from 'react';
import { HomepageBlockId, WidgetSpanOption } from '../../types/homepageConfig';

interface DraggableDashboardWidgetProps {
  id: HomepageBlockId;
  domId?: string;
  title: string;
  span: WidgetSpanOption;
  isArrangeMode: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  canMovePrev: boolean;
  canMoveNext: boolean;
  isEn: boolean;
  onDragStart: (id: HomepageBlockId) => void;
  onDragEnter: (id: HomepageBlockId) => void;
  onDropOn: (targetId: HomepageBlockId) => void;
  onDragEnd: () => void;
  onCycleSpan: (id: HomepageBlockId) => void;
  onMoveStep: (id: HomepageBlockId, delta: -1 | 1) => void;
  onHide: (id: HomepageBlockId) => void;
  children: React.ReactNode;
}

const SPAN_CLASS_MAP: Record<WidgetSpanOption, string> = {
  sm: 'md:col-span-4',
  md: 'md:col-span-6',
  lg: 'md:col-span-12',
};

const SPAN_LABEL_MAP: Record<WidgetSpanOption, { en: string; hi: string }> = {
  sm: { en: '1/3', hi: '१/३' },
  md: { en: '1/2', hi: '१/२' },
  lg: { en: 'Full', hi: 'पूर्ण' },
};

export const DraggableDashboardWidget: React.FC<DraggableDashboardWidgetProps> = ({
  id,
  domId,
  title,
  span,
  isArrangeMode,
  isDragging,
  isDropTarget,
  canMovePrev,
  canMoveNext,
  isEn,
  onDragStart,
  onDragEnter,
  onDropOn,
  onDragEnd,
  onCycleSpan,
  onMoveStep,
  onHide,
  children,
}) => {
  const spanLabel = SPAN_LABEL_MAP[span];

  return (
    <div
      id={domId}
      draggable
      onDragStart={(e) => {
        try {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', id);
        } catch {
          // ignore
        }
        onDragStart(id);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        try {
          e.dataTransfer.dropEffect = 'move';
        } catch {
          // ignore
        }
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        onDragEnter(id);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDropOn(id);
      }}
      onDragEnd={onDragEnd}
      className={`${SPAN_CLASS_MAP[span]} min-w-0 flex flex-col relative group rounded-2xl transition-all duration-150 ${
        isDragging ? 'opacity-45 scale-[0.98]' : 'opacity-100'
      } ${
        isDropTarget
          ? 'ring-2 ring-amber-500 ring-offset-2 ring-offset-light-background dark:ring-offset-dark-background scale-[1.01]'
          : isArrangeMode
            ? 'ring-1 ring-indigo-400/60 dark:ring-indigo-500/50 cursor-grab active:cursor-grabbing'
            : ''
      } motion-reduce:transition-none`}
    >
      {/* Arrange-Mode Header Strip (or subtle hover drag handle when Arrange Mode is off) */}
      {isArrangeMode ? (
        <div className="mb-1.5 px-2.5 py-1 rounded-xl border border-indigo-300/80 dark:border-indigo-700/80 bg-indigo-50/95 dark:bg-indigo-950/80 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0 font-semibold text-indigo-900 dark:text-indigo-200 select-none">
            <span
              className="material-symbols-outlined text-[15px] text-indigo-600 dark:text-indigo-400 cursor-grab shrink-0"
              aria-hidden="true"
            >
              drag_indicator
            </span>
            <span className="truncate">{title}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onCycleSpan(id)}
              title={isEn ? 'Cycle widget width (1/3, 1/2, Full)' : 'विजेट चौड़ाई बदलें (१/३, १/२, पूर्ण)'}
              className="min-h-[32px] sm:min-h-[26px] px-2.5 sm:px-2 py-0.5 rounded-md border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-dark-surface-container font-mono tabular-nums font-bold text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 whitespace-nowrap transition-colors"
            >
              {isEn ? spanLabel.en : spanLabel.hi}
            </button>
            <button
              type="button"
              onClick={() => onMoveStep(id, -1)}
              disabled={!canMovePrev}
              aria-label={isEn ? 'Move widget earlier' : 'विजेट पीछे ले जाएँ'}
              className="w-8 h-8 sm:w-6 sm:h-6 rounded-md border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-dark-surface-container flex items-center justify-center text-indigo-700 dark:text-indigo-300 disabled:opacity-35 hover:bg-indigo-100 dark:hover:bg-indigo-950/40 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px] sm:text-[14px]" aria-hidden="true">chevron_left</span>
            </button>
            <button
              type="button"
              onClick={() => onMoveStep(id, 1)}
              disabled={!canMoveNext}
              aria-label={isEn ? 'Move widget later' : 'विजेट आगे ले जाएँ'}
              className="w-8 h-8 sm:w-6 sm:h-6 rounded-md border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-dark-surface-container flex items-center justify-center text-indigo-700 dark:text-indigo-300 disabled:opacity-35 hover:bg-indigo-100 dark:hover:bg-indigo-950/40 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px] sm:text-[14px]" aria-hidden="true">chevron_right</span>
            </button>
            <button
              type="button"
              onClick={() => onHide(id)}
              aria-label={isEn ? `Hide ${title}` : `${title} छिपाएँ`}
              title={isEn ? 'Hide widget' : 'विजेट छिपाएँ'}
              className="w-8 h-8 sm:w-6 sm:h-6 rounded-md border border-rose-200 dark:border-rose-800 bg-white dark:bg-dark-surface-container flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px] sm:text-[14px]" aria-hidden="true">visibility_off</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          title={isEn ? 'Drag to reorder widget' : 'क्रम बदलने हेतु खींचें'}
          className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity absolute top-1.5 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 shadow-xs cursor-grab active:cursor-grabbing text-[10px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant select-none"
        >
          <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
            drag_indicator
          </span>
          <span className="hidden sm:inline whitespace-nowrap">
            {isEn ? 'Drag' : 'खींचें'}
          </span>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 [&>*]:flex-1 [&>*]:h-full">
        {children}
      </div>
    </div>
  );
};
