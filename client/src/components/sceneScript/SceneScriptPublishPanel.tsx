import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { SceneScriptProject } from '../../lib/sceneScriptTypes';
import { Button } from '../ui/Button';
import { YoutubePublishPanel } from '../share/YoutubePublishPanel';
import { TikTokPostPanel } from '../share/TikTokPostPanel';
import { ShareSheet } from '../ShareSheet';

interface Props {
  project: SceneScriptProject;
}

const COPIED_MS = 2000;

/** Default post caption built from the scene script's title, scripture reference, and end card / opening line. */
export function sceneScriptPostCaption(project: Pick<SceneScriptProject, 'meta' | 'endCard' | 'lines'>): string {
  const title = (project.meta?.title || '').trim();
  const ref = (project.meta?.reference || project.endCard?.reference || '').trim();
  const endText = (project.endCard?.text || '').trim();
  const leadLine = project.lines.find((l) => l.kind === 'narration' || l.kind === 'scripture')?.text?.trim() || '';
  const body = endText && endText.toLowerCase() !== title.toLowerCase() ? endText : leadLine;
  return [title, body, ref].filter(Boolean).join('\n\n');
}

/** Poster frames from finished shots, in shot order, for the YouTube thumbnail picker. */
export function sceneScriptPosterOptions(project: Pick<SceneScriptProject, 'shots'>): { label: string; path: string }[] {
  return project.shots.flatMap((s, i) => (
    s.clip?.status === 'done' && s.clip.posterUrl
      ? [{ label: `Shot ${i + 1}`, path: s.clip.posterUrl }]
      : []
  ));
}

function PostCaptionBox({ caption }: { caption: string }) {
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(caption);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
    timer.current = setTimeout(() => setCopied(null), COPIED_MS);
  };

  if (!caption) return null;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-bf-cream">Post caption</h3>
        <div className="flex items-center gap-3">
          <span role="status" className="inline-flex items-center gap-1 text-xs text-bf-sub">
            {copied === 'yes' && <><Check size={14} aria-hidden="true" />Copied</>}
            {copied === 'failed' && 'Could not copy. Select the text and copy it.'}
          </span>
          <Button variant="secondary" className="!px-3 !py-1.5 text-sm" onClick={() => { void copy(); }}>
            <Copy size={14} aria-hidden="true" /> Copy caption
          </Button>
        </div>
      </div>
      <p className="whitespace-pre-wrap rounded-lg border border-editor-line bg-bf-input p-3 text-sm text-bf-cream">{caption}</p>
    </div>
  );
}

/**
 * Publish & share panel for a finished Human Scene Script render:
 * YouTube (with shot poster thumbnails & scheduling), direct TikTok post,
 * copyable post caption, and universal ShareSheet options (matching Story & Render).
 */
export function SceneScriptPublishPanel({ project }: Props) {
  const videoUrl = project.render.status === 'done' ? project.render.url : undefined;
  if (!videoUrl) return null;

  const title = (project.meta?.title || '').trim() || 'Scene script video';
  const caption = sceneScriptPostCaption(project);
  const thumbnailOptions = sceneScriptPosterOptions(project);

  return (
    <div className="space-y-6 rounded-card border border-editor-line bg-bf-card p-4">
      <PostCaptionBox caption={caption} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <h3 className="text-sm font-semibold text-bf-cream">Publish to YouTube</h3>
          <YoutubePublishPanel
            key={videoUrl}
            videoUrl={videoUrl}
            initial={{ title, description: caption, thumbnailTitle: false }}
            thumbnailOptions={thumbnailOptions}
          />
        </div>

        <div className="min-w-0 space-y-6 border-t border-editor-line pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <TikTokPostPanel
            key={`tiktok:${videoUrl}`}
            videoUrl={videoUrl}
            caption={caption}
            title={title}
          />

          <div className="border-t border-editor-line pt-5">
            <ShareSheet
              videoUrl={videoUrl}
              caption={caption}
              title={title}
              filename={title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'scene-script'}
              hidePlayer
            />
          </div>
        </div>
      </div>
    </div>
  );
}
