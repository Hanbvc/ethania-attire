/* ==========================================================================
   ETHANIA ERP — Kantor virtual AI Agent: peta jalan agen
   --------------------------------------------------------------------------
   Kisi 25 cm di atas denah gedung + pencarian rute A*, supaya agen berjalan
   lewat pintu dan mengitari perabot, bukan menembusnya.
   ========================================================================== */
export class NavGrid {
    minX;
    minZ;
    size;
    pad;
    cols;
    rows;
    cells;
    constructor(minX, minZ, maxX, maxZ, size = 0.25, pad = 0.28) {
        this.minX = minX;
        this.minZ = minZ;
        this.size = size;
        this.pad = pad;
        this.cols = Math.ceil((maxX - minX) / size);
        this.rows = Math.ceil((maxZ - minZ) / size);
        this.cells = new Uint8Array(this.cols * this.rows);
    }
    /** Tandai persegi (pusat x,z; lebar w; dalam d) sebagai halangan. */
    block(x, z, w, d) {
        const c0 = Math.max(0, Math.floor((x - w / 2 - this.pad - this.minX) / this.size));
        const c1 = Math.min(this.cols - 1, Math.floor((x + w / 2 + this.pad - this.minX) / this.size));
        const r0 = Math.max(0, Math.floor((z - d / 2 - this.pad - this.minZ) / this.size));
        const r1 = Math.min(this.rows - 1, Math.floor((z + d / 2 + this.pad - this.minZ) / this.size));
        for (let r = r0; r <= r1; r++)
            for (let c = c0; c <= c1; c++)
                this.cells[r * this.cols + c] = 1;
    }
    free(x, z) {
        const i = this.index(x, z);
        return i >= 0 && !this.cells[i];
    }
    /** Titik-titik belok dari `from` ke `to` (tanpa titik awal). Tujuan yang terhalang diganti sel bebas terdekat.
        Bila tidak ada rute (seharusnya tidak terjadi), kembalikan garis lurus agar agen tetap sampai. */
    path(from, to) {
        let s = this.index(from[0], from[1]);
        let g = this.index(to[0], to[1]);
        if (s < 0 || g < 0)
            return [to];
        const startSnapped = !!this.cells[s];
        const goalSnapped = !!this.cells[g];
        if (startSnapped)
            s = this.nearest(s);
        if (goalSnapped)
            g = this.nearest(g);
        if (s < 0 || g < 0)
            return [to];
        const end = goalSnapped ? this.center(g) : to;
        if (s === g)
            return [end];
        const n = this.cells.length;
        const cost = new Float32Array(n).fill(Infinity);
        const prev = new Int32Array(n).fill(-1);
        const done = new Uint8Array(n);
        const open = [s];
        cost[s] = 0;
        const gc = g % this.cols;
        const gr = Math.floor(g / this.cols);
        const h = (i) => {
            const dc = Math.abs((i % this.cols) - gc);
            const dr = Math.abs(Math.floor(i / this.cols) - gr);
            return Math.max(dc, dr) + 0.414 * Math.min(dc, dr);
        };
        while (open.length) {
            let best = 0;
            for (let k = 1; k < open.length; k++)
                if (cost[open[k]] + h(open[k]) < cost[open[best]] + h(open[best]))
                    best = k;
            const cur = open[best];
            open[best] = open[open.length - 1];
            open.pop();
            if (cur === g)
                break;
            if (done[cur])
                continue;
            done[cur] = 1;
            const c = cur % this.cols;
            const r = Math.floor(cur / this.cols);
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (!dr && !dc)
                        continue;
                    const nc = c + dc;
                    const nr = r + dr;
                    if (nc < 0 || nr < 0 || nc >= this.cols || nr >= this.rows)
                        continue;
                    const ni = nr * this.cols + nc;
                    if (this.cells[ni] || done[ni])
                        continue;
                    // Serong hanya bila kedua sisi tegaknya bebas (tidak memotong sudut perabot).
                    if (dr && dc && (this.cells[r * this.cols + nc] || this.cells[nr * this.cols + c]))
                        continue;
                    const nd = cost[cur] + (dr && dc ? 1.414 : 1);
                    if (nd < cost[ni]) {
                        cost[ni] = nd;
                        prev[ni] = cur;
                        open.push(ni);
                    }
                }
            }
        }
        if (prev[g] < 0)
            return [to];
        const cellsPath = [];
        for (let i = g; i !== s && i >= 0; i = prev[i])
            cellsPath.push(this.center(i));
        cellsPath.reverse();
        cellsPath[cellsPath.length - 1] = end;
        // Luruskan: dari titik terakhir yang dipakai, lompat ke titik terjauh yang masih terlihat lurus tanpa halangan.
        const out = [];
        let anchor = startSnapped ? this.center(s) : from;
        if (startSnapped)
            out.push(anchor);
        let i = 0;
        while (i < cellsPath.length) {
            let j = cellsPath.length - 1;
            while (j > i && !this.clear(anchor, cellsPath[j]))
                j--;
            anchor = cellsPath[j];
            out.push(anchor);
            i = j + 1;
        }
        return out;
    }
    index(x, z) {
        const c = Math.floor((x - this.minX) / this.size);
        const r = Math.floor((z - this.minZ) / this.size);
        return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? -1 : r * this.cols + c;
    }
    center(i) {
        return [this.minX + ((i % this.cols) + 0.5) * this.size, this.minZ + (Math.floor(i / this.cols) + 0.5) * this.size];
    }
    /** Sel bebas terdekat dari sel `i` (mencari melebar, cincin demi cincin). */
    nearest(i) {
        const c = i % this.cols;
        const r = Math.floor(i / this.cols);
        for (let ring = 1; ring < 12; ring++) {
            let best = -1;
            let bestD = Infinity;
            for (let dr = -ring; dr <= ring; dr++) {
                for (let dc = -ring; dc <= ring; dc++) {
                    if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring)
                        continue;
                    const nc = c + dc;
                    const nr = r + dr;
                    if (nc < 0 || nr < 0 || nc >= this.cols || nr >= this.rows)
                        continue;
                    const ni = nr * this.cols + nc;
                    const d = dr * dr + dc * dc;
                    if (!this.cells[ni] && d < bestD) {
                        best = ni;
                        bestD = d;
                    }
                }
            }
            if (best >= 0)
                return best;
        }
        return -1;
    }
    /** Garis lurus a→b tidak menyentuh sel terhalang. */
    clear(a, b) {
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (this.size * 0.4)));
        for (let k = 0; k <= steps; k++) {
            if (!this.free(a[0] + (dx * k) / steps, a[1] + (dz * k) / steps))
                return false;
        }
        return true;
    }
}
