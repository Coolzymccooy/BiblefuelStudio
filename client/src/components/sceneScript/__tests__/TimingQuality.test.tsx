import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ProductionBar } from '../ProductionBar';
import type { SceneScriptProject } from '../../../lib/sceneScriptTypes';

function fixture(quality?: string): SceneScriptProject {
  return {
    scenes: [{ id: 's3', number: 3, title: 'Dry Ground' }],
    lines: [{ id: 'l3', sceneId: 's3', kind: 'narration', text: 'Hello', audio: { words: [{ text: 'Hello', start: 0, end: quality === 'unresolved' ? 0 : 1 }], ...(quality ? { timing: { quality } } : {}) } }],
    captions: { enabled: true }, timeline: null, needsVoice: false,
    running: { voice: false, shots: false, render: false }, shots: [],
    render: { status: 'idle' }, blockers: [],
    estimate: { clips: 0, refetch: 0, spentUsd: 0 },
  } as unknown as SceneScriptProject;
}
function mount(project: SceneScriptProject) {
  const onRender = vi.fn();
  const onRepairTiming = vi.fn();
  const onSetCaptions = vi.fn();
  render(<ProductionBar project={project} month={null} seedance busy={null} onVoice={vi.fn()} onSuggest={vi.fn()} onOrder={vi.fn()} onCancelShots={vi.fn()} onCancelRender={vi.fn()} onRender={onRender} onRepairTiming={onRepairTiming} onSetCaptions={onSetCaptions} />);
  return { onRender, onRepairTiming, onSetCaptions };
}
describe('Scene Script visible timing quality', () => {
  it('identifies the affected scene and words and retries only the failing line', () => {
    const broken = fixture('unresolved');
    const valid = fixture('native').lines[0];
    const { onRepairTiming, onRender } = mount({
      ...broken, lines: [{ ...valid, id: 'l1', sceneId: 's1' }, ...broken.lines],
    });
    expect(screen.getByText(/Scene 3 · Dry Ground/)).toBeTruthy();
    expect(screen.getByText(/Affected words: Hello/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Re-record affected lines' }));
    expect(onRepairTiming).toHaveBeenCalledWith(['l3']);
    expect(onRender).not.toHaveBeenCalled();
  });
  it('waits for already changed lines instead of starting a conflicting repair', () => {
    const { onRepairTiming } = mount({ ...fixture('unresolved'), needsVoice: true });
    const repair = screen.getByRole('button', { name: 'Re-record affected lines' });
    expect(repair).toBeDisabled();
    fireEvent.click(repair);
    expect(onRepairTiming).not.toHaveBeenCalled();
  });
  it('offers an explicit caption-free choice without automatically rendering', () => {
    const { onSetCaptions, onRender } = mount(fixture('unresolved'));
    fireEvent.click(screen.getByRole('button', { name: 'Turn captions off' }));
    expect(onSetCaptions).toHaveBeenCalledWith(false);
    expect(onRender).not.toHaveBeenCalled();
  });
  it('allows the operator to restore captions', () => {
    const { onSetCaptions } = mount({ ...fixture('unresolved'), captions: { enabled: false } });
    fireEvent.click(screen.getByRole('button', { name: 'Turn captions on' }));
    expect(onSetCaptions).toHaveBeenCalledWith(true);
  });

  it('blocks unresolved caption exports instead of silently losing words', () => {
    const { onRender } = mount(fixture('unresolved'));
    expect(screen.getByRole('alert').textContent).toContain('Caption export blocked');
    const button = screen.getByRole('button', { name: 'Render video' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onRender).not.toHaveBeenCalled();
  });
  it('permits caption-free output while keeping the unresolved warning', () => {
    const { onRender } = mount({ ...fixture('unresolved'), captions: { enabled: false } });
    expect(screen.getByText(/Unresolved word timing/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Render video' }));
    expect(onRender).toHaveBeenCalledOnce();
  });
  it('shows unknown for legacy projects, not verified', () => {
    mount(fixture());
    expect(screen.getByText(/Timing quality unknown/)).toBeTruthy();
  });
  it('exposes native provider evidence without promising acoustic accuracy', () => {
    mount(fixture('native'));
    expect(screen.getByText(/Native provider timing — not acoustically verified/)).toBeTruthy();
  });
});
