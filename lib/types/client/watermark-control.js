import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from 'react';
import { pickLocaleText } from './locale-language.js';
const REASONS = {
    'channel-unconfirmed': {
        zh: '此渠道尚未确认水印支持，可按接口文档配置对应操作的水印字段。',
        en: 'Watermark support is unconfirmed. Configure the matching operation using the channel documentation.',
        fr: 'La prise en charge du filigrane n’est pas confirmée. Configurez le champ correspondant selon la documentation du canal.',
        ru: 'Поддержка водяного знака не подтверждена. Настройте соответствующее поле по документации канала.',
    },
    'model-unconfirmed': {
        zh: '当前模型尚未确认水印支持。',
        en: 'Watermark support is unconfirmed for this model.',
        fr: 'La prise en charge du filigrane n’est pas confirmée pour ce modèle.',
        ru: 'Поддержка водяного знака для этой модели не подтверждена.',
    },
    'account-unconfirmed': {
        zh: '此接口的水印参数和账号开通条件尚未确认。',
        en: 'The watermark parameter and account requirements are unconfirmed for this API.',
        fr: 'Le paramètre de filigrane et les conditions de compte ne sont pas confirmés pour cette API.',
        ru: 'Параметр водяного знака и требования к аккаунту для этого API не подтверждены.',
    },
    'edit-format': {
        zh: '当前图生图请求格式不支持已配置的水印字段。',
        en: 'The configured watermark field is unavailable in this editing format.',
        fr: 'Le champ de filigrane configuré n’est pas disponible dans ce format d’édition.',
        ru: 'Настроенное поле водяного знака недоступно в этом формате редактирования.',
    },
    'no-api-control': {
        zh: '此接口没有已确认的可见水印开关。',
        en: 'No visible-watermark control has been confirmed for this API.',
        fr: 'Aucun contrôle de filigrane visible n’a été confirmé pour cette API.',
        ru: 'Для этого API не подтверждён переключатель видимого водяного знака.',
    },
};
/** Keep the control discoverable while clearly distinguishing confirmed and unknown contracts. */
export const WatermarkControl = ({ capability, value, onChange, lang }) => {
    const noteId = useId();
    const supported = capability.status === 'supported';
    const reason = pickLocaleText(lang, REASONS[capability.reason ?? 'channel-unconfirmed']);
    return _jsxs("label", { className: "dsh-ig-field-select", children: [_jsx("span", { id: `${noteId}-label`, children: pickLocaleText(lang, { zh: '可见水印', en: 'Visible watermark', fr: 'Filigrane visible', ru: 'Видимый водяной знак' }) }), _jsx("select", { value: supported ? value : 'default', disabled: !supported, "aria-labelledby": `${noteId}-label`, "aria-describedby": supported ? undefined : noteId, title: supported ? pickLocaleText(lang, { zh: '控制生成图片时添加的可见水印。', en: 'Controls the visible watermark added during generation.', fr: 'Contrôle le filigrane visible ajouté lors de la génération.', ru: 'Управляет видимым водяным знаком при генерации.' }) : reason, onChange: event => onChange(event.target.value), children: supported ? _jsxs(_Fragment, { children: [_jsx("option", { value: "default", children: pickLocaleText(lang, { zh: '渠道默认', en: 'Channel default', fr: 'Défaut du canal', ru: 'По умолчанию канала' }) }), _jsx("option", { value: "off", children: pickLocaleText(lang, { zh: '关闭', en: 'Off', fr: 'Désactivé', ru: 'Выкл.' }) }), _jsx("option", { value: "on", children: pickLocaleText(lang, { zh: '开启', en: 'On', fr: 'Activé', ru: 'Вкл.' }) })] }) : _jsx("option", { value: "default", children: capability.status === 'unknown'
                        ? pickLocaleText(lang, { zh: '支持未确认', en: 'Support unconfirmed', fr: 'Non confirmé', ru: 'Не подтверждено' })
                        : pickLocaleText(lang, { zh: '无已确认开关', en: 'No confirmed control', fr: 'Aucun contrôle confirmé', ru: 'Нет переключателя' }) }) }), !supported ? _jsx("small", { id: noteId, className: "dsh-ig-inline-note is-info", children: reason }) : null] });
};
//# sourceMappingURL=watermark-control.js.map