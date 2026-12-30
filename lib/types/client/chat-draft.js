import { videoCapability } from '../video-capabilities.js';
export function canStage(chat, withImage = false) {
    const a = chat.inputActions;
    return !!chat.sessionId && typeof chat.useInput === 'function' && typeof a?.captureInsertion === 'function'
        && typeof a.insertText === 'function' && (!withImage || (typeof a.addAttachments === 'function'
        && typeof a.removeAttachment === 'function' && typeof chat.draftOwner?.createDrafts === 'function'));
}
/**
 * Stage the displayed bytes in the session that owns the card. The host owns
 * attachment upload and the send action. Insert before any existing text so
 * selections and inline references are never replaced.
 */
export function stageDraft(chat, text, files, hasText) {
    const { inputActions: input, draftOwner: owner, sessionId } = chat;
    if (!input || !sessionId || !canStage(chat, files.length > 0) || !text.trim())
        return false;
    const at = input.captureInsertion();
    let added = false;
    let staged = false;
    const ids = [];
    try {
        if (files.length && owner) {
            ids.push(...owner.createDrafts(sessionId, files).map(draft => draft.id));
            if (ids.length !== files.length || !input.addAttachments(ids))
                return false;
            added = true;
        }
        staged = input.insertText(text + (hasText ? '\n' : ''), { ...at, start: 0, end: 0 });
        return staged;
    }
    finally {
        if (!staged)
            for (const id of ids) {
                if (added)
                    input.removeAttachment(id);
                owner?.releaseDraftAttachment?.(id);
            }
    }
}
/** Only advertise image inputs the selected channel accepts, including custom relays. */
export function videoRole(channel, image) {
    if (!channel.configured)
        return;
    if (!image)
        return 'text';
    const known = videoCapability(channel.provider, channel.model);
    const support = channel.capabilities ?? known;
    if (!support || !(known?.imageTypes ?? ['image/jpeg', 'image/png', 'image/webp']).includes(image.mediaType))
        return;
    if (support.frames === 'first-last' || support.frames === 'first')
        return support.frames;
    if (support.reference)
        return 'reference';
    return;
}
export function videoBrief(channel, role, ratio, seconds, last, zh) {
    const source = [channel.provider, channel.channel, channel.model].filter(Boolean).join(' / ');
    const subject = role === 'text' ? '' : role === 'reference'
        ? zh ? '用附件作参考图，' : 'Use the attached image as a visual reference. '
        : last && role === 'first-last'
            ? zh ? '按附件顺序用第一张作首帧、第二张作尾帧，' : 'Use the first attachment as the first frame and the second as the last frame. '
            : zh ? '用附件作首帧，' : 'Use the attached image as the first frame. ';
    const length = seconds ? seconds + (zh ? ' 秒的 ' : 's ') : '';
    return subject + (zh ? '使用 ' + source + ' 生成一段 ' + length + ratio + ' 视频。'
        : 'Generate one ' + length + ratio + ' video using ' + source + '. ');
}
//# sourceMappingURL=chat-draft.js.map