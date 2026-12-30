const pending = new Map();
const pendingVideos = new Map();
const pendingInspirations = new Map();
const consumers = new Set();
const videoConsumers = new Set();
const inspirationConsumers = new Set();
const availabilityListeners = new Set();
let delivering = false;
let deliveringVideos = false;
let deliveringInspirations = false;
let generation = 0;
/** History actions must not silently queue into a canvas that is not open. */
export function hasTlLandingConsumer() { return consumers.size > 0; }
export function subscribeTlLandingAvailability(listener) {
    availabilityListeners.add(listener);
    return () => { availabilityListeners.delete(listener); };
}
export function sendTlLandingToOpenCanvas(item) {
    if (!hasTlLandingConsumer())
        return false;
    pushTlLandings([{ ...item, onlyWhileCanvasOpen: true }]);
    return true;
}
/** Deliver immediately when a canvas is mounted, or queue until the Canvas tab opens. */
export function sendTlLanding(item) {
    if (hasTlLandingConsumer()) {
        sendTlLandingToOpenCanvas(item);
        return 'live';
    }
    pushTlLandings([item]);
    return 'queued';
}
/** Invalidates async landings that started before the user cleared the canvas. */
export function getTlLandingGeneration() { return generation; }
export function clearTlLandings() {
    generation += 1;
    pending.clear();
    pendingVideos.clear();
    pendingInspirations.clear();
}
/** Deliver an inspiration case or composed prompt to the infinite canvas. */
export function sendTlInspirationLanding(item) {
    const hasConsumer = inspirationConsumers.size > 0;
    if (!pendingInspirations.has(item.id))
        pendingInspirations.set(item.id, item);
    void deliverInspirations();
    return hasConsumer ? 'live' : 'queued';
}
/** Register a canvas consumer for inspiration landings. False means it unmounted before committing. */
export function registerTlInspirationLandingConsumer(consumer) {
    inspirationConsumers.add(consumer);
    void deliverInspirations();
    let registered = true;
    return () => {
        if (!registered)
            return;
        registered = false;
        inspirationConsumers.delete(consumer);
    };
}
async function deliverInspirations() {
    if (deliveringInspirations)
        return;
    deliveringInspirations = true;
    try {
        while (pendingInspirations.size > 0) {
            const consumer = inspirationConsumers.values().next().value;
            if (consumer === undefined)
                break;
            const batch = [...pendingInspirations.values()];
            let completed = true;
            try {
                completed = await consumer(batch);
            }
            catch (error) {
                console.warn('[dsh-image-gen] canvas inspiration landing failed:', error);
            }
            if (completed) {
                for (const item of batch) {
                    if (pendingInspirations.get(item.id) === item)
                        pendingInspirations.delete(item.id);
                }
            }
        }
    }
    finally {
        deliveringInspirations = false;
    }
}
/** Deliver one video immediately when a canvas is mounted, or queue until the Canvas tab opens. */
export function sendTlVideoLanding(item) {
    const hasConsumer = videoConsumers.size > 0;
    const queuedItem = hasConsumer ? { ...item, onlyWhileCanvasOpen: true } : item;
    if (!pendingVideos.has(item.video.id))
        pendingVideos.set(item.video.id, queuedItem);
    void deliverVideos();
    return hasConsumer ? 'live' : 'queued';
}
/** Register a canvas consumer for gallery videos. False means it unmounted before committing. */
export function registerTlVideoLandingConsumer(consumer) {
    videoConsumers.add(consumer);
    void deliverVideos();
    let registered = true;
    return () => {
        if (!registered)
            return;
        registered = false;
        videoConsumers.delete(consumer);
        if (videoConsumers.size === 0) {
            for (const [id, item] of pendingVideos) {
                if (item.onlyWhileCanvasOpen)
                    pendingVideos.delete(id);
            }
        }
    };
}
async function deliverVideos() {
    if (deliveringVideos)
        return;
    deliveringVideos = true;
    try {
        while (pendingVideos.size > 0) {
            const consumer = videoConsumers.values().next().value;
            if (consumer === undefined)
                break;
            const batch = [...pendingVideos.values()];
            let completed = true;
            try {
                completed = await consumer(batch);
            }
            catch (error) {
                console.warn('[dsh-image-gen] canvas video landing failed:', error);
            }
            if (completed) {
                for (const item of batch) {
                    if (pendingVideos.get(item.video.id) === item)
                        pendingVideos.delete(item.video.id);
                }
            }
        }
    }
    finally {
        deliveringVideos = false;
    }
}
/** Queue freshly generated images for the tldraw canvases. Safe to call anywhere. */
export function pushTlLandings(newItems) {
    for (const item of newItems) {
        if (!pending.has(item.galleryId))
            pending.set(item.galleryId, item);
    }
    void deliver();
}
/** Conversation results are admitted only while a canvas is mounted. */
export function pushTlLandingsLive(items) {
    if (consumers.size > 0)
        pushTlLandings(items);
}
/** Register a ready editor. False means it unmounted before committing. */
export function registerTlLandingConsumer(consumer) {
    const wasAvailable = hasTlLandingConsumer();
    consumers.add(consumer);
    if (!wasAvailable)
        for (const listener of availabilityListeners)
            listener();
    void deliver();
    let registered = true;
    return () => {
        if (!registered)
            return;
        registered = false;
        consumers.delete(consumer);
        if (consumers.size === 0) {
            for (const [id, item] of pending) {
                if (item.fromConversation || item.onlyWhileCanvasOpen)
                    pending.delete(id);
            }
            for (const listener of availabilityListeners)
                listener();
        }
    };
}
async function deliver() {
    if (delivering)
        return;
    delivering = true;
    try {
        while (pending.size > 0) {
            const consumer = consumers.values().next().value;
            if (consumer === undefined)
                break;
            const batch = [...pending.values()];
            let completed = true;
            try {
                completed = await consumer(batch);
            }
            catch (error) {
                // A failed batch must not become an infinite retry/replay loop.
                console.warn('[dsh-image-gen] canvas landing failed:', error);
            }
            if (completed) {
                for (const item of batch) {
                    if (pending.get(item.galleryId) === item)
                        pending.delete(item.galleryId);
                }
            }
        }
    }
    finally {
        delivering = false;
    }
}
//# sourceMappingURL=tl-canvas-bridge.js.map