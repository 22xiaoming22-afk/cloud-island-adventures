import {auraPlacement,FLOOR_CHARMS} from './adventureMotion.mjs';
export function drawSharedAura(ctx, id, art, time, front, face, head, sole = 512, opacity = 1) {
        const placement = auraPlacement(id), color = /jade|lotus|leaf|firefly/.test(id) ? '#a6f1cb' : /moon|snow|cloud/.test(id) ? '#baddff' : '#ffe493';
        if ((placement === 'halo' || placement === 'particles') !== front)
            return;
        ctx.save();
        ctx.globalAlpha = .76 * opacity;
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2;
        // Anchor the floor effect to the same sole as the final composition.
        // A head effect instead follows the registered hair point.
        if (placement === 'floor')
            ctx.translate(0, sole - 512);
        if (placement === 'halo' && head)
            ctx.translate(head.x - 256, head.y - 82);
        if (/^(gold|moon|jade)-halo$/.test(id) || placement === 'mandala' || id.endsWith('-circle')) {
            const floor = placement === 'floor', halo = placement === 'halo', x = 256, y = floor ? 507 : halo ? -12 : 245, rx = halo ? 80 : floor ? 185 : 230, ry = halo ? 18 : floor ? 43 : 230;
            ctx.shadowColor = color;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.setLineDash([3, 14]);
            ctx.beginPath();
            ctx.ellipse(x, y, rx * .84, ry * .84, 0, time * .12, Math.PI * 2 + time * .12);
            ctx.stroke();
            ctx.setLineDash([]);
            for (let i = 0; i < 12; i++) {
                const angle = i * Math.PI / 6 + time * .1;
                ctx.beginPath();
                ctx.ellipse(x + Math.cos(angle) * rx, y + Math.sin(angle) * ry, id === 'lotus-circle' ? 14 : 5, id === 'lotus-circle' ? 5 : 3, angle, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        else if (placement === 'particles') {
            for (let i = 0; i < 10; i++) {
                const x = 256 + (i % 2 ? -1 : 1) * (125 + Math.sin(time * .7 + i) * 22), y = 100 + (i * 43 + time * 12) % 370;
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(time * .2 + i);
                ctx.beginPath();
                ctx.ellipse(0, 0, id === 'leaf-charm' || id === 'blossom-charm' ? 6 : 3, 3, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
        else if (FLOOR_CHARMS[id]) {
            const fit = FLOOR_CHARMS[id], scale = Math.min(fit.width / art.width, fit.maxHeight / art.height), w = art.width * scale, h = art.height * scale;
            ctx.globalAlpha = .94 * opacity;
            ctx.translate(256, 0);
            if (fit.directional)
                ctx.scale(face < 0 ? -1 : 1, 1);
            ctx.drawImage(art, -w / 2, fit.bottom - h, w, h);
        }
        else {
            const floor = placement === 'floor', halo = placement === 'halo', w = halo ? 240 : 560, h = halo ? 110 : floor ? 140 : 550;
            ctx.drawImage(art, 256 - w / 2, halo ? -45 : floor ? 445 : -15, w, h);
        }
        ctx.restore();
    }
