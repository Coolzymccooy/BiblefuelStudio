import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SceneScriptPublishPanel, sceneScriptPostCaption, sceneScriptPosterOptions } from '../SceneScriptPublishPanel';
import type { SceneScriptProject } from '../../../lib/sceneScriptTypes';

const youtubeProps = vi.fn();
const tiktokProps = vi.fn();
const shareSheetProps = vi.fn();

vi.mock('../../share/YoutubePublishPanel', () => ({
  YoutubePublishPanel: (props: unknown) => { youtubeProps(props); return <div>YouTube panel</div>; },
}));
vi.mock('../../share/TikTokPostPanel', () => ({
  TikTokPostPanel: (props: unknown) => { tiktokProps(props); return <div>TikTok panel</div>; },
}));
vi.mock('../../ShareSheet', () => ({
  ShareSheet: (props: unknown) => { shareSheetProps(props); return <div>Share sheet</div>; },
}));

function fixture(over: Partial<SceneScriptProject> = {}): SceneScriptProject {
  return {
    id: 'p1',
    meta: { title: 'Make Room For The Rain', reference: '2 Kings 3:16–20', targetSec: 60, aspect: 'portrait', notes: [] },
    scenes: [],
    lines: [{ id: 'l1', sceneId: 's1', speaker: 'Narrator', tone: null, kind: 'narration', text: 'Three minutes to midnight.', emphasis: false, audio: null }],
    speakers: [{ name: 'Narrator' }],
    music: { cues: [], drops: [] },
    endCard: { reference: '2 Kings 3:16–20', text: 'MAKE ROOM FOR THE RAIN' },
    cast: {},
    look: { lead: '', peopleNote: '', style: '' },
    captions: { enabled: true, template: 'soft-box' },
    shots: [
      { id: 'sh1', sceneId: 's1', startLineId: 'l1', offsetSec: 0, text: '', montage: false, framing: '', suggested: false, effectivePrompt: '', similar: [], clip: { status: 'done', posterUrl: '/outputs/posters/sh1.jpg' }, refine: null, playback: null },
      { id: 'sh2', sceneId: 's1', startLineId: 'l1', offsetSec: 0, text: '', montage: false, framing: '', suggested: false, effectivePrompt: '', similar: [], clip: { status: 'idle' as 'done' }, refine: null, playback: null },
    ],
    timeline: null,
    voice: { status: 'done' },
    render: { status: 'done', url: '/outputs/scene-scripts/p1/video.mp4', durationSec: 59, sizeBytes: 36_000_000, renderSec: 120 },
    source: { ignored: [], warnings: [] },
    needsVoice: false,
    estimate: { clips: 0, seconds: 0, usd: 0, fromLibrary: 0, spentUsd: 0, totalUsd: 0, benchmarkUsd: 10, overBenchmark: false },
    blockers: [],
    running: { voice: false, shots: false, render: false },
    ...over,
  };
}

describe('SceneScriptPublishPanel', () => {
  it('renders YouTube, TikTok, and ShareSheet with poster thumbnails once rendered', () => {
    const project = fixture();
    render(<SceneScriptPublishPanel project={project} />);

    expect(screen.getByText('YouTube panel')).toBeInTheDocument();
    expect(screen.getByText('TikTok panel')).toBeInTheDocument();
    expect(screen.getByText('Share sheet')).toBeInTheDocument();
    expect(youtubeProps).toHaveBeenCalledWith(expect.objectContaining({
      videoUrl: '/outputs/scene-scripts/p1/video.mp4',
      thumbnailOptions: [{ label: 'Shot 1', path: '/outputs/posters/sh1.jpg' }],
    }));
    expect(tiktokProps).toHaveBeenCalledWith(expect.objectContaining({
      videoUrl: '/outputs/scene-scripts/p1/video.mp4',
      title: 'Make Room For The Rain',
    }));
    expect(shareSheetProps).toHaveBeenCalledWith(expect.objectContaining({
      videoUrl: '/outputs/scene-scripts/p1/video.mp4',
      hidePlayer: true,
    }));
  });

  it('renders nothing before a render finishes', () => {
    const { container } = render(<SceneScriptPublishPanel project={fixture({ render: { status: 'idle' } })} />);
    expect(container.firstChild).toBeNull();
  });

  it('builds a clean caption and poster list', () => {
    const project = fixture();
    expect(sceneScriptPostCaption(project)).toContain('Make Room For The Rain');
    expect(sceneScriptPostCaption(project)).toContain('2 Kings 3:16–20');
    expect(sceneScriptPosterOptions(project)).toEqual([{ label: 'Shot 1', path: '/outputs/posters/sh1.jpg' }]);
  });
});
