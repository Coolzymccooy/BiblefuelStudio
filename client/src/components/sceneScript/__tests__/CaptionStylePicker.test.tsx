import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CaptionStylePicker } from '../CaptionStylePicker';
import { DEFAULT_HUMAN_TEMPLATE } from '../../../lib/captionTemplates';

describe('CaptionStylePicker', () => {
  it('shows the reference single-line templates and emits template, accent, position, and toggle edits', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <CaptionStylePicker
        value={{ enabled: true, template: 'soft-box', accent: 'gold', position: 'lower' }}
        defaultTemplate={DEFAULT_HUMAN_TEMPLATE}
        onChange={onChange}
      />,
    );

    const select = screen.getByLabelText('Caption template') as HTMLSelectElement;
    expect(select.value).toBe('soft-box');
    await user.selectOptions(select, 'editorial-serif');
    expect(onChange).toHaveBeenCalledWith({ template: 'editorial-serif' });

    await user.selectOptions(screen.getByLabelText('Position'), 'safe');
    expect(onChange).toHaveBeenCalledWith({ position: 'safe' });

    await user.click(screen.getByRole('button', { name: 'Ember Amber' }));
    expect(onChange).toHaveBeenCalledWith({ accent: 'amber' });

    await user.click(screen.getByRole('switch', { name: 'Captions' }));
    expect(onChange).toHaveBeenCalledWith({ enabled: false });
  });

  it('hides template controls when captions are switched off', () => {
    render(
      <CaptionStylePicker
        value={{ enabled: false }}
        defaultTemplate={DEFAULT_HUMAN_TEMPLATE}
        onChange={vi.fn()}
      />,
    );
    expect(screen.queryByLabelText('Caption template')).toBeNull();
  });
});
