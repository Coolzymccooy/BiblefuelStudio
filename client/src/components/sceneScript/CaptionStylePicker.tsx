import {
  CAPTION_ACCENTS,
  CAPTION_POSITIONS,
  CAPTION_TEMPLATES,
  resolveClientCaptions,
  type CaptionAccentId,
  type CaptionPositionId,
  type CaptionTemplateId,
  type SceneScriptCaptions,
} from '../../lib/captionTemplates';
import { Select } from '../ui/Select';

interface Props {
  value: SceneScriptCaptions | undefined;
  defaultTemplate: CaptionTemplateId;
  disabled?: boolean;
  helpText?: string;
  idPrefix?: string;
  onChange: (patch: Partial<SceneScriptCaptions>) => void;
}

const GROUPS = ['Single-line (Timely)', 'Next-gen Kinetic', 'Classic'] as const;

function TemplateMiniPreview({ template, accentHex }: { template: CaptionTemplateId; accentHex: string }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-12 items-center justify-center overflow-hidden rounded-lg border border-editor-line bg-gradient-to-b from-[#1e1711] to-[#0f0c09] px-3 select-none"
    >
      {template === 'soft-box' && (
        <span className="inline-flex items-center gap-1 rounded-md bg-black/60 px-2.5 py-1 text-xs font-medium text-white shadow">
          <span>Everyone</span>
          <span style={{ color: accentHex }}>checks</span>
        </span>
      )}
      {template === 'editorial-serif' && (
        <span className="inline-flex items-baseline gap-1 font-serif text-sm tracking-tight text-white [transform:scaleX(0.86)]">
          <span>That</span>
          <span className="text-base italic">curse</span>
          <span>is</span>
        </span>
      )}
      {template === 'liquid-pill' && (
        <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/50 px-2 py-0.5 text-xs font-bold text-white">
          <span>Three</span>
          <span className="rounded px-1.5 py-0.5 text-[#140E06]" style={{ background: accentHex }}>minutes</span>
        </span>
      )}
      {template === 'cinema-focus' && (
        <span className="inline-flex items-baseline gap-1 text-xs text-white/90">
          <span>give you</span>
          <span className="font-serif text-base font-bold italic" style={{ color: accentHex }}>courage</span>
        </span>
      )}
      {template === 'editorial-sweep' && (
        <span className="flex flex-col items-center leading-tight">
          <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#EADEC9]">may God give</span>
          <span className="font-serif text-sm font-bold italic text-[#FFF5DE] underline decoration-2 underline-offset-2" style={{ textDecorationColor: accentHex }}>
            courage
          </span>
        </span>
      )}
      {template === 'kinetic-slam' && (
        <span className="inline-flex items-center gap-1 font-black uppercase tracking-wide text-sm text-white -rotate-1">
          <span>SHE</span>
          <span style={{ color: accentHex }}>KNEW.</span>
        </span>
      )}
      {template === 'whisper-script' && (
        <span className="inline-flex items-baseline gap-1 text-xs text-white/80">
          <span>renew your</span>
          <span className="font-serif text-base font-bold italic" style={{ color: accentHex }}>hope.</span>
        </span>
      )}
      {template === 'classic-paged' && (
        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-white">
          <span>She</span>
          <span style={{ color: accentHex }}>knew.</span>
        </span>
      )}
    </div>
  );
}

/**
 * Shared Remotion caption controls for Scene Script (Human & Cartoon):
 * on/off switch, next-gen template selector with mini preview, accent swatches, and position.
 */
export function CaptionStylePicker({
  value,
  defaultTemplate,
  disabled = false,
  helpText = 'Timed captions synced to every spoken word.',
  idPrefix = 'captions',
  onChange,
}: Props) {
  const current = resolveClientCaptions(value, defaultTemplate);
  const selectedMeta = CAPTION_TEMPLATES.find((t) => t.id === current.template) ?? CAPTION_TEMPLATES[0];
  const accentHex = CAPTION_ACCENTS.find((a) => a.id === current.accent)?.hex ?? '#F3C25A';

  return (
    <div className="space-y-3 rounded-lg border border-editor-line/70 bg-editor-panel/40 p-3">
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={current.enabled}
          aria-labelledby={`${idPrefix}-label`}
          aria-describedby={`${idPrefix}-help`}
          disabled={disabled}
          onClick={() => onChange({ enabled: !current.enabled })}
          className={`relative mt-0.5 inline-flex h-6 w-10 shrink-0 items-center rounded-full border transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-editor-accent disabled:cursor-not-allowed disabled:opacity-60 ${
            current.enabled ? 'border-transparent bg-accent-fill' : 'border-editor-line bg-editor-panel'
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block h-4 w-4 rounded-full transition-transform duration-150 motion-reduce:transition-none ${
              current.enabled ? 'translate-x-5 bg-accent-ink' : 'translate-x-1 bg-editor-dim'
            }`}
          />
        </button>
        <div className="min-w-0">
          <span id={`${idPrefix}-label`} className="text-sm font-medium text-bf-cream">Captions</span>
          <p id={`${idPrefix}-help`} className="text-xs text-bf-muted">{helpText}</p>
        </div>
      </div>

      {current.enabled && (
        <div className="space-y-2.5 border-t border-editor-line/60 pt-2.5">
          <div className="space-y-1.5">
            <label htmlFor={`${idPrefix}-template`} className="block text-xs font-medium text-bf-sub">
              Caption template
            </label>
            <Select
              id={`${idPrefix}-template`}
              value={current.template}
              disabled={disabled}
              onChange={(e) => onChange({ template: e.target.value as CaptionTemplateId })}
              className="!py-1.5 text-xs"
            >
              {GROUPS.map((group) => (
                <optgroup key={group} label={group}>
                  {CAPTION_TEMPLATES.filter((t) => t.group === group).map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </optgroup>
              ))}
            </Select>
            <TemplateMiniPreview template={current.template} accentHex={accentHex} />
            <p className="text-xs text-bf-muted">{selectedMeta.description}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <label htmlFor={`${idPrefix}-position`} className="text-xs text-bf-sub">Position</label>
              <Select
                id={`${idPrefix}-position`}
                value={current.position}
                disabled={disabled}
                onChange={(e) => onChange({ position: e.target.value as CaptionPositionId })}
                className="!w-32 !py-1 text-xs"
              >
                {CAPTION_POSITIONS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </Select>
            </div>

            {selectedMeta.usesAccent && (
              <div className="flex items-center gap-1.5" role="group" aria-label="Caption accent color">
                <span className="text-xs text-bf-sub">Accent</span>
                {CAPTION_ACCENTS.map((a) => {
                  const active = current.accent === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      disabled={disabled}
                      title={a.label}
                      aria-label={a.label}
                      aria-pressed={active}
                      onClick={() => onChange({ accent: a.id as CaptionAccentId })}
                      className={`h-5 w-5 rounded-full border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bf-gold disabled:opacity-50 ${
                        active ? 'border-bf-cream ring-2 ring-bf-gold/60' : 'border-white/25 hover:border-white/60'
                      }`}
                      style={{ backgroundColor: a.hex }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
