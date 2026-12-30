var __addDisposableResource = (this && this.__addDisposableResource) || function (env, value, async) {
    if (value !== null && value !== void 0) {
        if (typeof value !== "object" && typeof value !== "function") throw new TypeError("Object expected.");
        var dispose, inner;
        if (async) {
            if (!Symbol.asyncDispose) throw new TypeError("Symbol.asyncDispose is not defined.");
            dispose = value[Symbol.asyncDispose];
        }
        if (dispose === void 0) {
            if (!Symbol.dispose) throw new TypeError("Symbol.dispose is not defined.");
            dispose = value[Symbol.dispose];
            if (async) inner = dispose;
        }
        if (typeof dispose !== "function") throw new TypeError("Object not disposable.");
        if (inner) dispose = function() { try { inner.call(this); } catch (e) { return Promise.reject(e); } };
        env.stack.push({ value: value, dispose: dispose, async: async });
    }
    else if (async) {
        env.stack.push({ async: true });
    }
    return value;
};
var __disposeResources = (this && this.__disposeResources) || (function (SuppressedError) {
    return function (env) {
        function fail(e) {
            env.error = env.hasError ? new SuppressedError(e, env.error, "An error was suppressed during disposal.") : e;
            env.hasError = true;
        }
        var r, s = 0;
        function next() {
            while (r = env.stack.pop()) {
                try {
                    if (!r.async && s === 1) return s = 0, env.stack.push(r), Promise.resolve().then(next);
                    if (r.dispose) {
                        var result = r.dispose.call(r.value);
                        if (r.async) return s |= 2, Promise.resolve(result).then(next, function(e) { fail(e); return next(); });
                    }
                    else s |= 1;
                }
                catch (e) {
                    fail(e);
                }
            }
            if (s === 1) return env.hasError ? Promise.reject(env.error) : Promise.resolve();
            if (env.hasError) throw env.error;
        }
        return next();
    };
})(typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
});
import { BufferSource, BufferTarget, EncodedAudioPacketSource, EncodedPacketSink, EncodedVideoPacketSource, Input, MP4, Mp4OutputFormat, Output } from 'mediabunny';
function compatible(ok) {
    if (!ok)
        throw new Error('Incompatible MP4 tracks');
}
// MP4 stores AVC parameter sets outside the samples. Even the same model can
// change its PPS between shots. Repeat the current sets at each key frame so
// decoding and seeking do not depend on the previous shot's configuration.
function parameterSets(config) {
    compatible(config.description instanceof Uint8Array);
    const bytes = Buffer.from(config.description);
    compatible(bytes[0] === 1 && (bytes[4] & 3) === 3);
    const sets = [];
    let offset = 5;
    for (const mask of [31, 255]) {
        const count = bytes.readUInt8(offset++) & mask;
        compatible(count);
        for (let i = 0; i < count; i++) {
            const size = bytes.readUInt16BE(offset);
            compatible(size && offset + 2 + size <= bytes.length);
            sets.push(Buffer.from([0, 0]), bytes.subarray(offset, offset + size + 2));
            offset += size + 2;
        }
    }
    return Buffer.concat(sets);
}
export async function joinMp4(clips, load, signal, options) {
    const mute = options?.mute === true;
    const target = new BufferTarget();
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const video = new EncodedVideoPacketSource('avc');
    const audio = new EncodedAudioPacketSource('aac');
    let signature;
    let offset = 0;
    let audioSamples = 0;
    try {
        for (const clip of clips) {
            const env_1 = { stack: [], error: void 0, hasError: false };
            try {
                signal.throwIfAborted();
                const input = __addDisposableResource(env_1, new Input({ formats: [MP4], source: new BufferSource(await load(clip.id)) }), false);
                const [v] = await input.getVideoTracks();
                const [rawAudio] = await input.getAudioTracks();
                compatible(v && await v.getRotation() === 0 && (await input.getTracks()).length === (rawAudio ? 2 : 1) && clip.seconds > 0);
                const a = mute ? undefined : rawAudio;
                const vc = await v.getDecoderConfig();
                const ac = await a?.getDecoderConfig();
                compatible(vc && vc.codec.startsWith('avc1.') && (!a || ac?.codec === 'mp4a.40.2'));
                const sets = parameterSets(vc);
                const current = JSON.stringify([vc.codec, vc.codedWidth, vc.codedHeight, vc.colorSpace, ac]);
                if (!signature) {
                    signature = current;
                    output.addVideoTrack(video);
                    if (a)
                        output.addAudioTrack(audio);
                    await output.start();
                }
                compatible(signature === current);
                let end = 0;
                for await (const packet of new EncodedPacketSink(v).packets()) {
                    signal.throwIfAborted();
                    compatible(end || (packet.type === 'key' && packet.timestamp === 0));
                    end = Math.max(end, packet.timestamp + packet.duration);
                    const data = packet.type === 'key' ? Buffer.concat([sets, packet.data]) : packet.data;
                    await video.add(packet.clone({ timestamp: offset + packet.timestamp, data }), { decoderConfig: vc });
                }
                compatible(end > 0 && Math.abs(end - clip.seconds) < 0.1);
                if (a && ac) {
                    const rate = ac.sampleRate;
                    const cut = (offset + end) * rate;
                    // AAC-LC decodes in whole 1024-sample frames. Round each cut against
                    // the absolute timeline so padding cannot accumulate over many shots.
                    const frames = clip === clips.at(-1) ? Math.ceil(cut / 1024 - 1e-6) : Math.round(cut / 1024);
                    const stop = frames * 1024;
                    for await (const packet of new EncodedPacketSink(a).packets()) {
                        signal.throwIfAborted();
                        // Skip AAC encoder priming instead of overlapping the preceding shot.
                        if (packet.timestamp < 0 || packet.timestamp >= end)
                            continue;
                        if (audioSamples >= stop)
                            break;
                        const duration = Math.min(1024, clip === clips.at(-1) ? cut - audioSamples : 1024) / rate;
                        await audio.add(packet.clone({ timestamp: audioSamples / rate, duration }), { decoderConfig: ac });
                        audioSamples += 1024;
                    }
                    // The last picture cut can fall inside the next AAC frame. That frame
                    // is not necessarily present before the video track ends, so a final
                    // shortfall of one frame is a valid result rather than a failed join.
                    compatible(clip === clips.at(-1) ? audioSamples <= stop : audioSamples === stop);
                }
                offset += end;
            }
            catch (e_1) {
                env_1.error = e_1;
                env_1.hasError = true;
            }
            finally {
                __disposeResources(env_1);
            }
        }
        await output.finalize();
        compatible(target.buffer);
        return Buffer.from(target.buffer);
    }
    finally {
        if (output.state === 'started')
            await output.cancel();
    }
}
//# sourceMappingURL=video-remux.js.map