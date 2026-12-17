import { useEffect, useState } from 'react';

import { Button, Dialog, FormField, Icon, IconButton } from '@components';
import { BUTTON_VARIANT, DIALOG_SIZE, FIELD_CONTROL_CLASSES, ICON_BUTTON_VARIANT } from '@constants';
import type { TimeSegmentInput, TimeShortcut, WorkDayKind } from '@app-types';
import { cn, formatIsoDateFr } from '@utils';

import { formatMinutes } from './work.utils';

export type DayLaneDraft = {
  dayKind: WorkDayKind;
  segments: TimeSegmentInput[];
  pauseMinutes: number;
  /** Durée optionnelle (récup), en minutes. */
  durationMinutes: number | null;
  notes: string;
  existingId: string | null;
};

const DAY_KIND_OPTIONS: Array<{ value: WorkDayKind; label: string }> = [
  { value: 'worked', label: 'Travail' },
  { value: 'cp', label: 'CP' },
  { value: 'recup', label: 'Récup' },
  { value: 'ferie', label: 'Férié' },
];

export function clearsSegments(kind: WorkDayKind): boolean {
  return kind === 'cp' || kind === 'recup';
}

type WorkDayDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  workDate: string;
  planned: DayLaneDraft;
  actual: DayLaneDraft;
  shortcuts: TimeShortcut[];
  timeTrackingEnabled: boolean;
  busy?: boolean;
  isPublicHoliday?: boolean;
  /** Navigation jour précédent / suivant (ex. pointage depuis l’accueil). */
  onPrevDay?: () => void;
  onNextDay?: () => void;
  onChangePlanned: (next: DayLaneDraft) => void;
  onChangeActual: (next: DayLaneDraft) => void;
  onCopyPlannedToActual: () => void;
  onSave: () => void;
  onDelete: (lane: 'planned' | 'actual') => void;
};

function emptySegment(kind: WorkDayKind = 'worked'): TimeSegmentInput {
  return { start: '08:00', end: '12:00', kind };
}

function segmentKind(segment: TimeSegmentInput): WorkDayKind {
  return segment.kind ?? 'worked';
}

function hasAbsenceSegments(segments: TimeSegmentInput[]): boolean {
  return segments.some((seg) => segmentKind(seg) !== 'worked');
}

function segmentSpanMinutes(segments: TimeSegmentInput[], pauseMinutes: number): number {
  let gross = 0;
  for (const seg of segments) {
    if (segmentKind(seg) !== 'worked') continue;
    const [sh, sm] = seg.start.split(':').map(Number);
    const [eh, em] = seg.end.split(':').map(Number);
    const start = sh * 60 + sm;
    let end = eh * 60 + em;
    if (end === 0 && start > 0) end = 24 * 60;
    gross += Math.max(0, end - start);
  }
  return Math.max(0, gross - pauseMinutes);
}

function laneMinutes(draft: DayLaneDraft): number {
  if (draft.dayKind === 'cp') return 0;
  if (draft.dayKind === 'recup') return Math.max(0, draft.durationMinutes ?? 0);
  if (draft.dayKind === 'ferie' && draft.segments.length === 0) return 0;
  return segmentSpanMinutes(draft.segments, draft.pauseMinutes);
}

function hoursFromMinutes(minutes: number | null | undefined): string {
  if (minutes == null || minutes <= 0) return '';
  const hours = minutes / 60;
  return Number.isInteger(hours) ? String(hours) : String(Number(hours.toFixed(2))).replace('.', ',');
}

function parseHoursToMinutes(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized || normalized === '.') return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 60);
}

function RecupDurationField({
  id,
  minutes,
  onChangeMinutes,
}: {
  id: string;
  minutes: number | null;
  onChangeMinutes: (minutes: number | null) => void;
}) {
  const [raw, setRaw] = useState(() => hoursFromMinutes(minutes));

  useEffect(() => {
    setRaw(hoursFromMinutes(minutes));
  }, [minutes]);

  return (
    <FormField label="Durée en heures" htmlFor={id}>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className={cn(FIELD_CONTROL_CLASSES, 'text-title font-semibold tabular-nums')}
        placeholder="ex. 8 ou 3,5"
        value={raw}
        onChange={(e) => {
          const next = e.target.value;
          setRaw(next);
          if (next.trim() === '') {
            onChangeMinutes(null);
            return;
          }
          // Ne parse que si la saisie est un nombre complet (autorise "3," en cours).
          if (/^\d+([.,]\d*)?$/.test(next.trim())) {
            const endsWithSep = /[.,]$/.test(next.trim());
            if (!endsWithSep) onChangeMinutes(parseHoursToMinutes(next));
          }
        }}
        onBlur={() => {
          const parsed = parseHoursToMinutes(raw);
          onChangeMinutes(parsed);
          setRaw(hoursFromMinutes(parsed));
        }}
      />
      <p className="mt-1 text-[11px] text-fg-muted">
        Optionnel — apparaît dans la colonne TOTAL du PDF. Sans durée, estimation = journée type.
      </p>
    </FormField>
  );
}

function applyDayKind(draft: DayLaneDraft, dayKind: WorkDayKind): DayLaneDraft {
  if (dayKind === 'cp') {
    return { ...draft, dayKind, segments: [], pauseMinutes: 0, durationMinutes: null };
  }
  if (dayKind === 'recup') {
    return { ...draft, dayKind, segments: [], pauseMinutes: 0, durationMinutes: draft.durationMinutes };
  }
  if (dayKind === 'ferie' && draft.segments.length === 0 && !clearsSegments(draft.dayKind)) {
    return { ...draft, dayKind, durationMinutes: null };
  }
  if (dayKind === 'worked' && draft.segments.length === 0) {
    return {
      ...draft,
      dayKind,
      durationMinutes: null,
      segments: [emptySegment('worked'), { start: '13:30', end: '18:00', kind: 'worked' }],
      pauseMinutes: draft.pauseMinutes || 30,
    };
  }
  return { ...draft, dayKind, durationMinutes: null };
}

function DayKindPicker({
  value,
  onChange,
  idPrefix,
}: {
  value: WorkDayKind;
  onChange: (kind: WorkDayKind) => void;
  idPrefix: string;
}) {
  return (
    <div
      className="inline-flex flex-wrap rounded-control border border-border-subtle bg-card p-0.5"
      role="group"
      aria-label="Type de journée"
    >
      {DAY_KIND_OPTIONS.map((option) => (
        <button
          key={option.value}
          id={`${idPrefix}-kind-${option.value}`}
          type="button"
          className={cn(
            'rounded-[calc(var(--radius-control)-2px)] px-2 py-1 text-[11px] font-medium transition',
            value === option.value
              ? 'bg-accent text-white shadow-sm'
              : 'text-fg-secondary hover:bg-subtle hover:text-fg-primary',
          )}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function LaneEditor({
  draft,
  onChange,
  shortcuts,
  showShortcuts,
  idPrefix,
}: {
  draft: DayLaneDraft;
  onChange: (next: DayLaneDraft) => void;
  shortcuts: TimeShortcut[];
  showShortcuts: boolean;
  idPrefix: string;
}) {
  const blocked = clearsSegments(draft.dayKind);
  const segments = draft.segments.length > 0 ? draft.segments : blocked ? [] : [emptySegment()];
  const mixed = !blocked && hasAbsenceSegments(segments);

  const setSegment = (index: number, patch: Partial<TimeSegmentInput>) => {
    onChange({
      ...draft,
      dayKind: draft.dayKind === 'ferie' ? 'ferie' : 'worked',
      segments: segments.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <DayKindPicker
        value={draft.dayKind}
        idPrefix={idPrefix}
        onChange={(dayKind) => onChange(applyDayKind(draft, dayKind))}
      />

      {blocked ? (
        <div className="flex flex-col gap-3 rounded-control border border-border-subtle bg-page p-3 dark:bg-elevated">
          {draft.dayKind === 'recup' ? (
            <>
              <RecupDurationField
                id={`${idPrefix}-duration`}
                minutes={draft.durationMinutes ?? null}
                onChangeMinutes={(durationMinutes) => onChange({ ...draft, durationMinutes })}
              />
              {(draft.durationMinutes ?? 0) > 0 ? (
                <p className="text-control tabular-nums text-fg-secondary">
                  Total PDF :{' '}
                  <strong className="text-fg-primary">{formatMinutes(draft.durationMinutes ?? 0)}</strong>
                </p>
              ) : (
                <p className="text-[11px] text-fg-muted">
                  Sans durée, la récup compte comme une journée type pour l’estimation (TOTAL PDF = —).
                </p>
              )}
            </>
          ) : (
            <p className="text-control text-fg-secondary">
              Congés payés — pas d’horaires à saisir. Compté comme une journée type pour l’estimation.
            </p>
          )}
          <FormField label="Notes" htmlFor={`${idPrefix}-notes-abs`}>
            <input
              id={`${idPrefix}-notes-abs`}
              className={FIELD_CONTROL_CLASSES}
              value={draft.notes}
              onChange={(e) => onChange({ ...draft, notes: e.target.value })}
              placeholder="Optionnel"
            />
          </FormField>
        </div>
      ) : (
        <>
          {draft.dayKind === 'ferie' ? (
            <p className="text-[11px] text-fg-muted">
              Férié : laissez vide pour une journée non travaillée, ou saisissez des heures si vous avez travaillé.
            </p>
          ) : null}

          {showShortcuts && shortcuts.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {shortcuts.map((shortcut) => (
                <button
                  key={shortcut.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      dayKind: draft.dayKind === 'ferie' ? 'ferie' : 'worked',
                      segments: shortcut.segments.map((s) => ({
                        start: s.start,
                        end: s.end,
                        kind: (s.kind ?? 'worked') as WorkDayKind,
                      })),
                      pauseMinutes: shortcut.pauseMinutes,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-control border border-border-subtle bg-subtle px-2.5 py-1.5 text-control text-fg-secondary transition hover:border-accent hover:bg-accent-tint hover:text-accent-press"
                >
                  <Icon name="bolt" className="text-icon-sm" />
                  {shortcut.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex flex-col gap-2 rounded-control border border-border-subtle bg-page p-3 dark:bg-elevated">
            {segments.length === 0 ? (
              <p className="text-control text-fg-muted">Aucun créneau — journée fériée non travaillée.</p>
            ) : (
              segments.map((segment, index) => {
                const kind = segmentKind(segment);
                return (
                  <div
                    key={index}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-[6.75rem_1fr_auto_1fr_auto] sm:items-end"
                  >
                    <FormField
                      label={index === 0 ? 'Type' : undefined}
                      htmlFor={`${idPrefix}-kind-seg-${index}`}
                    >
                      <select
                        id={`${idPrefix}-kind-seg-${index}`}
                        className={FIELD_CONTROL_CLASSES}
                        value={kind}
                        onChange={(e) => setSegment(index, { kind: e.target.value as WorkDayKind })}
                      >
                        {DAY_KIND_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </FormField>
                    <FormField label={index === 0 ? 'Début' : undefined} htmlFor={`${idPrefix}-start-${index}`}>
                      <input
                        id={`${idPrefix}-start-${index}`}
                        type="time"
                        className={FIELD_CONTROL_CLASSES}
                        value={segment.start}
                        onChange={(e) => setSegment(index, { start: e.target.value })}
                      />
                    </FormField>
                    <span className="hidden text-fg-muted sm:mb-2.5 sm:inline">→</span>
                    <FormField label={index === 0 ? 'Fin' : undefined} htmlFor={`${idPrefix}-end-${index}`}>
                      <input
                        id={`${idPrefix}-end-${index}`}
                        type="time"
                        className={FIELD_CONTROL_CLASSES}
                        value={segment.end}
                        onChange={(e) => setSegment(index, { end: e.target.value })}
                      />
                    </FormField>
                    <IconButton
                      variant={ICON_BUTTON_VARIANT.ghost}
                      icon="close"
                      aria-label="Retirer le créneau"
                      className="justify-self-end sm:mb-0.5 sm:justify-self-auto"
                      disabled={segments.length <= 1 && draft.dayKind !== 'ferie'}
                      onClick={() =>
                        onChange({
                          ...draft,
                          segments: segments.filter((_, i) => i !== index),
                        })
                      }
                    />
                  </div>
                );
              })
            )}
            <Button
              type="button"
              variant={BUTTON_VARIANT.ghost}
              fullWidth={false}
              className="h-9 w-auto self-start px-2"
              onClick={() =>
                onChange({
                  ...draft,
                  dayKind: draft.dayKind === 'ferie' ? 'ferie' : 'worked',
                  segments: [...segments, emptySegment('worked')],
                })
              }
            >
              <Icon name="add" className="text-icon-sm" />
              Créneau
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
            <FormField label="Pause (min)" htmlFor={`${idPrefix}-pause`}>
              <input
                id={`${idPrefix}-pause`}
                type="number"
                min={0}
                className={FIELD_CONTROL_CLASSES}
                value={draft.pauseMinutes}
                onChange={(e) => onChange({ ...draft, pauseMinutes: Number(e.target.value) || 0 })}
              />
            </FormField>
            <FormField label="Notes" htmlFor={`${idPrefix}-notes`}>
              <input
                id={`${idPrefix}-notes`}
                className={FIELD_CONTROL_CLASSES}
                value={draft.notes}
                onChange={(e) => onChange({ ...draft, notes: e.target.value })}
                placeholder="Optionnel"
              />
            </FormField>
          </div>

          {mixed ? (
            <p className="text-[11px] text-fg-muted">
              Absence partielle — l’estimation comble jusqu’à la journée type.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

function LaneColumn({
  title,
  idPrefix,
  draft,
  onChange,
  shortcuts,
  busy,
  onDelete,
}: {
  title: string;
  idPrefix: string;
  draft: DayLaneDraft;
  onChange: (next: DayLaneDraft) => void;
  shortcuts: TimeShortcut[];
  busy: boolean;
  onDelete?: () => void;
}) {
  const kindLabel =
    DAY_KIND_OPTIONS.find((o) => o.value === draft.dayKind)?.label ?? draft.dayKind;

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium tracking-wide text-fg-muted uppercase">{title}</p>
          <p className="text-title font-semibold tabular-nums">
            {draft.dayKind === 'cp' ||
            (draft.dayKind === 'recup' && !(draft.durationMinutes && draft.durationMinutes > 0)) ||
            (draft.dayKind === 'ferie' && draft.segments.length === 0)
              ? kindLabel
              : formatMinutes(laneMinutes(draft))}
          </p>
        </div>
        {onDelete ? (
          <Button
            type="button"
            variant={BUTTON_VARIANT.dangerOutline}
            fullWidth={false}
            className="h-9 w-auto px-3"
            disabled={busy}
            onClick={onDelete}
          >
            Supprimer
          </Button>
        ) : null}
      </div>
      <LaneEditor draft={draft} onChange={onChange} shortcuts={shortcuts} showShortcuts idPrefix={idPrefix} />
    </section>
  );
}

export function WorkDayDialog({
  isOpen,
  onClose,
  workDate,
  planned,
  actual,
  shortcuts,
  timeTrackingEnabled,
  busy = false,
  isPublicHoliday = false,
  onPrevDay,
  onNextDay,
  onChangePlanned,
  onChangeActual,
  onCopyPlannedToActual,
  onSave,
  onDelete,
}: WorkDayDialogProps) {
  const canCopyPlanned =
    timeTrackingEnabled && (planned.segments.length > 0 || clearsSegments(planned.dayKind) || planned.dayKind === 'ferie');
  const canNavigate = Boolean(onPrevDay || onNextDay);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Journée"
      icon="schedule"
      size={timeTrackingEnabled ? DIALOG_SIZE.wide : DIALOG_SIZE.large}
    >
      <div className="mt-2 flex flex-col gap-4">
        {canNavigate ? (
          <div className="flex items-center justify-center gap-1">
            <IconButton
              variant={ICON_BUTTON_VARIANT.ghost}
              icon="chevron_left"
              aria-label="Jour précédent"
              disabled={busy || !onPrevDay}
              onClick={onPrevDay}
            />
            <p className="min-w-0 flex-1 text-center text-control font-medium text-fg-primary sm:px-2">
              {formatIsoDateFr(workDate, { weekday: 'long' })}
              {isPublicHoliday ? (
                <span className="ms-2 inline-flex rounded-control bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning-strong">
                  Férié
                </span>
              ) : null}
            </p>
            <IconButton
              variant={ICON_BUTTON_VARIANT.ghost}
              icon="chevron_right"
              aria-label="Jour suivant"
              disabled={busy || !onNextDay}
              onClick={onNextDay}
            />
          </div>
        ) : (
          <p className="text-control text-fg-muted">
            {formatIsoDateFr(workDate, { weekday: 'long' })}
            {isPublicHoliday ? (
              <span className="ms-2 inline-flex rounded-control bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning-strong">
                Férié
              </span>
            ) : null}
          </p>
        )}

        <div className={cn('grid items-start gap-6', timeTrackingEnabled && 'lg:grid-cols-2')}>
          <LaneColumn
            title="Prévu"
            idPrefix="planned"
            draft={planned}
            onChange={onChangePlanned}
            shortcuts={shortcuts}
            busy={busy}
            onDelete={planned.existingId ? () => onDelete('planned') : undefined}
          />
          {timeTrackingEnabled ? (
            <LaneColumn
              title="Réel"
              idPrefix="actual"
              draft={actual}
              onChange={onChangeActual}
              shortcuts={shortcuts}
              busy={busy}
              onDelete={actual.existingId ? () => onDelete('actual') : undefined}
            />
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4">
          {timeTrackingEnabled ? (
            <Button
              type="button"
              variant={BUTTON_VARIANT.neutral}
              fullWidth={false}
              className="w-auto px-3"
              disabled={busy || !canCopyPlanned}
              onClick={onCopyPlannedToActual}
            >
              <Icon name="content_copy" className="text-icon-sm" />
              Copier le prévu → réel
            </Button>
          ) : null}
          <div className="ms-auto flex flex-wrap gap-2">
            <Button
              type="button"
              variant={BUTTON_VARIANT.dangerOutline}
              fullWidth={false}
              className="w-auto px-3"
              disabled={busy}
              onClick={onClose}
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant={BUTTON_VARIANT.success}
              fullWidth={false}
              className="w-auto px-4"
              loading={busy}
              onClick={onSave}
            >
              Enregistrer
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

export { emptySegment, segmentSpanMinutes };
