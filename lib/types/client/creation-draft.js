export function emptyHome() {
    return {
        mode: 'ai',
        scene: '',
        text: '',
        files: [],
        style: null,
        use: '',
        point: '',
        ir: '3:4',
        vr: '16:9',
        seconds: 5,
    };
}
/** Only stage editable drafts. Neither endpoint here submits a model request. */
export async function stageCreation(draft, intent, target, upload) {
    const { files, text, style, mode, point, use } = draft;
    const product = mode === 'product';
    const attachments = style ? [...files, style.file] : files;
    if (product && !files.length)
        throw new Error('先从素材库选择一张商品图，或上传本地图片。');
    if (intent?.key === 'edit' && !files.length)
        throw new Error('请先添加一张要编辑的原图。');
    if (mode === 'video' && files.length > 1)
        throw new Error('视频草稿只接收一张首帧图，请移除多余的图片。');
    if (!text.trim() && !attachments.length)
        throw new Error('先描述需求，或添加一张图片。');
    const prompt = [
        intent?.brief,
        product && '请为这件商品策划一套营销内容。',
        text.trim(),
        product && use && '用途：' + use,
        product && point && '卖点：' + point,
        style && '风格参考（最后一张图）：' + style.title,
    ]
        .filter(Boolean)
        .join('\n') || '请根据图片帮我构思画面。';
    if (mode === 'ai' || product) {
        if (!target.session)
            throw new Error('请先在当前工作区选择会话。需求和图片已保留。');
        if (target.disabled)
            throw new Error('当前会话仍在加载，稍后再试。');
        return target.toChat(attachments, prompt);
    }
    if (!target.workspace)
        throw new Error('请先在 DSH 选择工作区。');
    const refs = attachments.length ? await upload(attachments) : [];
    if (refs.length !== attachments.length || refs.some((ref) => !ref?.attachmentId))
        throw new Error('未能添加全部参考图，请换一张图片。');
    if (mode === 'image') {
        target.createDraft({ image: true, prompt, size: draft.ir, refs });
    }
    else {
        // The style is a reference, even when there is no starting image.
        const frames = {
            ...(files.length ? { firstFrame: refs[0] } : {}),
            ...(style ? { reference: refs[files.length] } : {}),
        };
        target.createDraft({ image: false, prompt, size: draft.vr, seconds: draft.seconds, frames });
    }
}
//# sourceMappingURL=creation-draft.js.map