import { studioModelForMode, studioModelOptionsForMode, studioProfileConfigured, studioTargetKey, VIDEO_RATIOS, } from '../../shared.js';
import { clipDurations, durationRange } from '../../video-plan.js';
export function imageModelChoices(profiles, mode) {
    return profiles.filter(p => studioProfileConfigured(p, mode)).flatMap(profile => {
        const target = studioTargetKey(profile.provider, profile.channel);
        const preferred = studioModelForMode(profile, mode);
        const models = studioModelOptionsForMode(profile, mode);
        return (models.length ? models : [{ value: preferred, label: preferred }]).map(option => ({
            profile, target, model: option.value, label: option.label, preferred: option.value === preferred,
        }));
    });
}
export function activeImageChoice(choices, data, defaultTarget) {
    const target = data.generationTarget ?? data.provider ?? defaultTarget;
    const matching = choices.filter(choice => choice.target === target);
    const available = matching.length ? matching : choices.filter(choice => choice.target === defaultTarget);
    return available.find(choice => choice.model === (data.generationModel ?? data.model))
        ?? available.find(choice => choice.preferred) ?? available[0]
        ?? choices.find(choice => choice.preferred) ?? choices[0];
}
export function activeVideoChannel(channels = [], defaultSource, draft) {
    const id = draft.provider === 'openai-compat' ? 'openai-compat:' + (draft.channel ?? '') : draft.provider;
    return channels.find(c => c.id === id)
        ?? channels.find(c => c.id === defaultSource && c.configured)
        ?? channels.find(c => c.configured) ?? channels[0];
}
/** Keep valid custom durations from existing nodes, even outside the quick presets. */
export function videoParameters(channel, draft) {
    const ratios = channel?.provider === 'google' ? ['16:9', '9:16'] : [...VIDEO_RATIOS];
    const range = durationRange(channel?.provider, channel?.model);
    const requested = Number(draft.seconds);
    const { options: durations, custom } = clipDurations(range, requested);
    return {
        ratios,
        custom,
        durations: durations.map(String),
        size: ratios.includes(draft.size) ? draft.size : ratios[0] ?? '16:9',
        // The duration picker uses an empty selection for model-defined timing.
        seconds: draft.seconds === '' ? '' : String(durations.includes(requested) ? requested : durations[0]),
    };
}
//# sourceMappingURL=canvas-composer.js.map