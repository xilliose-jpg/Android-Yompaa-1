import React, { useState } from 'react';
import { Archive, ArchiveRestore, Edit3, Plus, Shield, X } from 'lucide-react';
import {
  CURRENT_SCHEMA_VERSION,
  type Category,
  type CategoryColorToken,
  type EntityId,
  type SharingVisibility,
} from '../domain/types';
import type { AppStrings } from '../i18n/strings';
import {
  CATEGORY_COLOR_TOKENS,
  CATEGORY_ICONS,
  CATEGORY_STYLE_MAP,
  getCategoryIcon,
} from './categoryTheme';

interface CategoryManagerViewProps {
  workspaceId: EntityId;
  categories: readonly Category[];
  strings: AppStrings;
  onSaveCategory: (category: Category, expectedLocalVersion?: number) => Promise<void>;
}

const DURATION_PRESETS = [15, 30, 45, 60, 90, 120] as const;

export const CategoryManagerView: React.FC<CategoryManagerViewProps> = ({
  workspaceId,
  categories,
  strings,
  onSaveCategory,
}) => {
  const [editing, setEditing] = useState<Category | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [label, setLabel] = useState('');
  const [colorToken, setColorToken] = useState<CategoryColorToken>('blue');
  const [icon, setIcon] = useState('briefcase');
  const [defaultDurationMinutes, setDefaultDurationMinutes] = useState(60);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderOffset, setReminderOffset] = useState(15);
  const [suggestedVisibility, setSuggestedVisibility] = useState<SharingVisibility>('private');
  const [suggestedOpenToJoin, setSuggestedOpenToJoin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeCategories = categories.filter((c) => !c.archived);
  const archivedCategories = categories.filter((c) => c.archived);

  const openCreate = () => {
    setEditing(null);
    setIsCreating(true);
    setLabel('');
    setColorToken('blue');
    setIcon('briefcase');
    setDefaultDurationMinutes(60);
    setReminderEnabled(false);
    setReminderOffset(15);
    setSuggestedVisibility('private');
    setSuggestedOpenToJoin(false);
    setError(null);
  };

  const openEdit = (cat: Category) => {
    setIsCreating(false);
    setEditing(cat);
    setLabel(cat.label);
    setColorToken(cat.colorToken);
    setIcon(cat.icon);
    setDefaultDurationMinutes(cat.defaultDurationMinutes);
    setReminderEnabled(cat.defaultReminder.enabled);
    setReminderOffset(cat.defaultReminder.offsetMinutes);
    setSuggestedVisibility(cat.sharingSuggestion.suggestedVisibility);
    setSuggestedOpenToJoin(cat.sharingSuggestion.suggestedOpenToJoin);
    setError(null);
  };

  const closeForm = () => {
    setEditing(null);
    setIsCreating(false);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = label.trim();
    if (!trimmed) {
      setError(strings.editor.validationTitleRequired);
      return;
    }

    const id =
      editing?.id ??
      (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `cat_${crypto.randomUUID()}`
        : `cat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

    const candidate: Category = {
      id,
      workspaceId,
      label: trimmed,
      colorToken,
      icon,
      defaultDurationMinutes: Math.max(5, Math.min(1440, Math.round(defaultDurationMinutes) || 60)),
      defaultReminder: {
        enabled: reminderEnabled,
        offsetMinutes: Math.max(0, Math.min(1440, Math.round(reminderOffset) || 0)),
      },
      sharingSuggestion: {
        suggestedVisibility,
        suggestedOpenToJoin: suggestedVisibility === 'permittedDetail' ? suggestedOpenToJoin : false,
      },
      archived: editing?.archived ?? false,
      localVersion: editing?.localVersion,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    };

    setSaving(true);
    try {
      await onSaveCategory(candidate, editing?.localVersion);
      closeForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async (cat: Category) => {
    await onSaveCategory({ ...cat, archived: !cat.archived }, cat.localVersion);
  };

  const showForm = isCreating || editing !== null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{strings.categories.heading}</h1>
          <p className="mt-1 text-sm text-[var(--yompaa-text-muted)]">
            {strings.categories.subtitle}
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--yompaa-action)] px-4 py-2 text-sm font-bold text-[var(--yompaa-on-action)] hover:bg-[var(--yompaa-action-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{strings.categories.addCategory}</span>
          </button>
        )}
      </div>

      {/* Create / Edit Category Form */}
      {showForm && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">
              {editing ? strings.categories.editCategory : strings.categories.addCategory}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              aria-label={strings.common.close}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--yompaa-surface-muted)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div>
            <label htmlFor="cat-label" className="block text-sm font-semibold mb-1.5">
              {strings.categories.labelField}
            </label>
            <input
              id="cat-label"
              type="text"
              maxLength={80}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={strings.categories.labelPlaceholder}
              className="w-full min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Color tokens */}
            <div>
              <span className="block text-sm font-semibold mb-1.5">
                {strings.categories.colorField}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORY_COLOR_TOKENS.map((tok) => {
                  const style = CATEGORY_STYLE_MAP[tok];
                  const selected = colorToken === tok;
                  return (
                    <button
                      key={tok}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setColorToken(tok)}
                      className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                        selected
                          ? `border-[var(--yompaa-text)] ${style.tintSurface} ring-1 ${style.ringColor}`
                          : 'border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)]'
                      }`}
                    >
                      <span className={`h-3 w-3 rounded-full shrink-0 ${style.dot}`} />
                      <span>{strings.categories.colorNames[tok]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Icon picker */}
            <div>
              <span className="block text-sm font-semibold mb-1.5">
                {strings.categories.iconField}
              </span>
              <div className="grid grid-cols-4 gap-2">
                {CATEGORY_ICONS.map(({ id: iconId, Icon }) => {
                  const selected = icon === iconId;
                  return (
                    <button
                      key={iconId}
                      type="button"
                      aria-label={iconId}
                      aria-pressed={selected}
                      onClick={() => setIcon(iconId)}
                      className={`flex min-h-[44px] items-center justify-center rounded-xl border ${
                        selected
                          ? 'border-[var(--yompaa-action)] bg-[var(--yompaa-action)] text-[var(--yompaa-on-action)]'
                          : 'border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] hover:bg-[var(--yompaa-surface-muted)]'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Default Duration */}
          <div>
            <label htmlFor="cat-duration" className="block text-sm font-semibold mb-1.5">
              {strings.categories.durationField}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {DURATION_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDefaultDurationMinutes(mins)}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-semibold tabular-nums ${
                    defaultDurationMinutes === mins
                      ? 'border-[var(--yompaa-action)] bg-[var(--yompaa-action)] text-[var(--yompaa-on-action)]'
                      : 'border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)]'
                  }`}
                >
                  {mins} {strings.categories.minutesSuffix}
                </button>
              ))}
              <input
                id="cat-duration"
                type="number"
                min={5}
                max={1440}
                value={defaultDurationMinutes}
                onChange={(e) => setDefaultDurationMinutes(Number(e.target.value) || 30)}
                className="w-24 min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3 py-1.5 text-sm tabular-nums"
              />
            </div>
          </div>

          {/* Default reminder preference */}
          <div className="rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] p-3.5 space-y-2">
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#0047FF]"
              />
              <span>{strings.categories.defaultReminderField}</span>
            </label>
            {reminderEnabled && (
              <div className="flex items-center gap-2">
                <label htmlFor="cat-rem-offset" className="text-xs font-semibold">
                  {strings.editor.reminderOffsetLabel}
                </label>
                <input
                  id="cat-rem-offset"
                  type="number"
                  min={0}
                  max={1440}
                  value={reminderOffset}
                  onChange={(e) => setReminderOffset(Number(e.target.value) || 0)}
                  className="w-24 min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-2.5 py-1 text-sm tabular-nums"
                />
              </div>
            )}
          </div>

          {/* Inert future sharing suggestion */}
          <div className="rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] p-3.5 space-y-2">
            <label htmlFor="cat-sharing" className="flex items-center gap-1.5 text-xs font-bold">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{strings.categories.sharingSuggestionField}</span>
            </label>
            <select
              id="cat-sharing"
              value={suggestedVisibility}
              onChange={(e) => setSuggestedVisibility(e.target.value as SharingVisibility)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-sm"
            >
              <option value="private">{strings.categories.visibilityPrivate}</option>
              <option value="busyOnly">{strings.categories.visibilityBusyOnly}</option>
              <option value="permittedDetail">{strings.categories.visibilityPermitted}</option>
            </select>
            {suggestedVisibility === 'permittedDetail' && (
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={suggestedOpenToJoin}
                  onChange={(e) => setSuggestedOpenToJoin(e.target.checked)}
                  className="h-4 w-4 accent-[#0047FF]"
                />
                <span>{strings.categories.openToJoinSuggestion}</span>
              </label>
            )}
            <p className="text-xs text-[var(--yompaa-text-muted)]">
              {strings.categories.sharingSuggestionNote}
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[var(--yompaa-danger-border)] bg-[var(--yompaa-danger-surface)] px-3 py-2 text-xs font-semibold text-[var(--yompaa-danger)]"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-4 py-2 text-sm font-semibold"
            >
              {strings.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-[var(--yompaa-action)] px-5 py-2 text-sm font-bold text-[var(--yompaa-on-action)] hover:bg-[var(--yompaa-action-hover)] disabled:opacity-50"
            >
              {strings.common.save}
            </button>
          </div>
        </form>
      )}

      {/* Active Categories List */}
      {activeCategories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] p-6 text-center">
          <p className="text-sm text-[var(--yompaa-text-muted)]">{strings.categories.emptyBody}</p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {activeCategories.map((cat) => {
            const Icon = getCategoryIcon(cat.icon);
            const style = CATEGORY_STYLE_MAP[cat.colorToken];
            return (
              <li
                key={cat.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.tintSurface}`}
                  >
                    <Icon className="h-5 w-5 text-[var(--yompaa-text)]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${style.dot}`} />
                      <h3 className="truncate text-sm font-bold">{cat.label}</h3>
                    </div>
                    <p className="mt-1 text-xs text-[var(--yompaa-text-muted)] tabular-nums">
                      {cat.defaultDurationMinutes} {strings.categories.minutesSuffix}
                      {cat.defaultReminder.enabled
                        ? ` · ${strings.editor.reminderOffsetLabel}: ${cat.defaultReminder.offsetMinutes}`
                        : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    aria-label={`${strings.today.editButton} ${cat.label}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--yompaa-border)] hover:bg-[var(--yompaa-surface-muted)]"
                  >
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleArchive(cat)}
                    aria-label={`${strings.categories.archiveButton} ${cat.label}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--yompaa-border)] hover:bg-[var(--yompaa-surface-muted)]"
                  >
                    <Archive className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Archived Categories */}
      {archivedCategories.length > 0 && (
        <section className="space-y-3 pt-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--yompaa-text-muted)]">
              {strings.categories.archivedHeading}
            </h2>
            <p className="text-xs text-[var(--yompaa-text-muted)]">
              {strings.categories.archivedNotice}
            </p>
          </div>
          <ul className="space-y-2">
            {archivedCategories.map((cat) => {
              const style = CATEGORY_STYLE_MAP[cat.colorToken];
              return (
                <li
                  key={cat.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] px-4 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`h-2.5 w-2.5 rounded-full shrink-0 opacity-70 ${style.dot}`} />
                    <span className="truncate text-sm font-medium text-[var(--yompaa-text-muted)]">
                      {cat.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleArchive(cat)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-1.5 text-xs font-semibold"
                  >
                    <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{strings.categories.unarchiveButton}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
};
