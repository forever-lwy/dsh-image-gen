function deliveryText(prompt) {
    if (prompt === undefined)
        return undefined;
    const collapsed = prompt.replace(/\s+/g, ' ').trim();
    if (collapsed.length === 0)
        return undefined;
    return collapsed.length <= 80 ? collapsed : `${collapsed.slice(0, 79)}…`;
}
/** Register successful image files in the host's optional turn-deliverables feed. */
export function registerImageDeliverables(ctx, logger) {
    const pending = new WeakMap();
    const note = (exec, values, prompts) => {
        const files = values.flatMap((value, index) => {
            if (typeof value.savedTo !== 'string' || value.savedTo.length === 0)
                return [];
            const description = deliveryText(prompts[index]);
            return [{ path: value.savedTo, ...(description === undefined ? {} : { description }) }];
        });
        if (files.length === 0 || exec.agent === undefined || typeof ctx.get !== 'function')
            return;
        const agents = ctx.get('agents');
        if (typeof agents?.turnBoundaryOf !== 'function')
            return;
        if (typeof exec.agent.session.append !== 'function')
            return;
        const session = exec.agent.session;
        const boundary = agents.turnBoundaryOf(session);
        if (boundary === undefined || boundary.openTurnStartSeq === null)
            return;
        const current = pending.get(exec);
        if (current === undefined) {
            pending.set(exec, { session, turn: boundary.lastTurn, callId: exec.callId, files });
            return;
        }
        for (const file of files) {
            if (!current.files.some(existing => existing.path === file.path))
                current.files.push(file);
        }
    };
    if (typeof ctx.on !== 'function')
        return { note };
    ctx.on('tools/result', (exec, result) => {
        const delivery = pending.get(exec);
        pending.delete(exec);
        if (delivery === undefined || result.isError)
            return;
        try {
            delivery.session.append('deliverables/presented', { turn: delivery.turn, callId: delivery.callId, files: delivery.files });
        }
        catch (error) {
            logger.warn(`dsh-image-gen: failed to register image deliverables: ${error instanceof Error ? error.message : String(error)}`);
        }
    });
    return { note };
}
//# sourceMappingURL=deliverables.js.map