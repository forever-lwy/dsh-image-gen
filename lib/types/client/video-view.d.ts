import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import { type VideoAsset, type VideoStudioInput } from '../shared.js';
import type { ConversationNodeDefinitionLike } from './image-result-node.js';
import type { LocaleService } from './gallery-view.js';
import { type GalleryVideo } from './gallery-store.js';
interface VideoState {
    film?: VideoAsset;
    assets: readonly VideoAsset[];
    seq: number;
}
export declare const videoDefinition: ConversationNodeDefinitionLike<VideoState>;
export declare function watchVideoJob(service: unknown, sessionId: string): ((id: string, update: (line: string) => void) => () => void) | undefined;
export declare function videoProgressText(line: string, zh: boolean): string;
type VideoWatch = ReturnType<typeof watchVideoJob>;
/** Tool rows stay compact. Full prompts and diagnostic output remain inspectable. */
export declare function VideoToolRow(props: PropsRuntime<'tool.call.toolview'> & {
    locale?: LocaleService;
    watch?: VideoWatch;
}): import("react").JSX.Element;
/** Decode a single frame only for visible thumbnails, then release the decoder. */
export declare function VideoThumbnail({ asset, pixels }: {
    asset: VideoAsset;
    pixels?: number;
}): import("react").JSX.Element;
/** The film owns its edit order. A reused shot keeps its original task and turn. */
export declare function videoGalleryRecords(assets: readonly VideoAsset[], film?: VideoAsset, sessionId?: string, input?: VideoStudioInput): GalleryVideo[];
export declare function VideoResultNode({ node, locale, sessionId, input }: {
    node: {
        data: VideoState;
    };
    locale?: LocaleService;
    sessionId?: string;
    input?: VideoStudioInput;
}): import("react").JSX.Element;
export declare function VideoClipStrip({ assets, index, select, zh, overview }: {
    assets: readonly VideoAsset[];
    index: number;
    select: (id: string) => void;
    zh: boolean;
    overview?: {
        label: string;
        show: () => void;
    } | undefined;
}): import("react").JSX.Element;
export {};
