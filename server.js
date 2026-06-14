import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import WebTorrent from 'webtorrent';
import fileUpload from 'express-fileupload';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { loadConfig, saveConfig, config, getConfig } from './lib/config.js';
import { createTorrentManager } from './lib/torrent-manager.js';
import { createScheduler } from './lib/scheduler.js';
import { createRSSManager } from './lib/rss.js';
import { createSearch } from './lib/search.js';
import { createWebhookManager } from './lib/webhooks.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load config
loadConfig();

// Initialize WebTorrent client with config settings
const clientOpts = {
    maxConns: config.maxConns || 100,
    torrentPort: config.port || 0,
    dht: config.enableDht !== false,
    tracker: true,
    lsd: config.enableLsd !== false,
    utPex: config.enablePex !== false,
    natUpnp: config.enableUpnp !== false,
    natPmp: config.enableNatPmp !== false,
    secure: config.secure || 1,
    utp: true,
};
const client = new WebTorrent(clientOpts);
client.on('error', (err) => console.error('WebTorrent Error:', err));

// Apply bandwidth limits
const bw = config.bandwidth || {};
if (bw.globalDl > 0) client.throttleDownload(bw.globalDl * 1024);
if (bw.globalUl > 0) client.throttleUpload(bw.globalUl * 1024);

// Express app setup
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });

// Core modules
const manager = createTorrentManager(client, io);
const scheduler = createScheduler(client);
const search = createSearch();
const webhooks = createWebhookManager();

// RSS manager (depends on torrent manager)
let rssManager = null;
function getRSS() {
    if (!rssManager) rssManager = createRSSManager(manager);
    return rssManager;
}

// Middleware
app.use(express.json());
app.use(fileUpload({ createParentPath: true }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0, etag: false, lastModified: false, setHeaders: (res) => { res.set('Cache-Control', 'no-cache'); } }));

// === API Routes ===

// Settings
app.get('/api/settings', (req, res) => {
    const c = getConfig();
    res.json({
        downloadPath: c.downloadPath,
        promptOnAdd: c.promptOnAdd !== false,
        port: c.port || 0,
        connection: c.connection || {
            maxConns: c.maxConns || 100,
            maxConnsPerTorrent: c.maxConnsPerTorrent || 25,
            enableDht: c.enableDht !== false,
            enablePex: c.enablePex !== false,
            enableLsd: c.enableLsd !== false,
        },
        enableUpnp: c.enableUpnp !== false,
        enableNatPmp: c.enableNatPmp !== false,
        secure: c.secure || 1,
        bandwidth: c.bandwidth || {},
        queue: c.queue || {},
        labels: c.labels || {},
        categories: c.categories || {},
        boost: c.boost || {},
        schedule: c.schedule || { enabled: false },
        rss: c.rss || { feeds: [], filters: [], pollInterval: 15 },
        search: c.search || { jackettUrl: '', jackettApiKey: '', enabled: false },
        webhooks: c.webhooks || {},
        ui: c.ui || {},
    });
});

function settingsResponse(c) {
    return {
        downloadPath: c.downloadPath,
        promptOnAdd: c.promptOnAdd !== false,
        port: c.port || 0,
        connection: c.connection || {
            maxConns: c.maxConns || 100,
            maxConnsPerTorrent: c.maxConnsPerTorrent || 25,
            enableDht: c.enableDht !== false,
            enablePex: c.enablePex !== false,
            enableLsd: c.enableLsd !== false,
        },
        enableUpnp: c.enableUpnp !== false,
        enableNatPmp: c.enableNatPmp !== false,
        secure: c.secure || 1,
        bandwidth: c.bandwidth || {},
        queue: c.queue || {},
        labels: c.labels || {},
        categories: c.categories || {},
        boost: c.boost || {},
        schedule: c.schedule || { enabled: false },
        rss: c.rss || { feeds: [], filters: [], pollInterval: 15 },
        search: c.search || { jackettUrl: '', jackettApiKey: '', enabled: false },
        webhooks: c.webhooks || {},
        ui: c.ui || {},
    };
}

app.post('/api/settings', (req, res) => {
    const body = req.body;
    const c = config;

    if (body.downloadPath && typeof body.downloadPath === 'string') {
        try {
            if (!fs.existsSync(body.downloadPath)) fs.mkdirSync(body.downloadPath, { recursive: true });
            c.downloadPath = body.downloadPath;
            // Remove legacy flat keys if present
            delete c.maxConns;
            delete c.maxConnsPerTorrent;
            delete c.enableDht;
            delete c.enablePex;
            delete c.enableLsd;
        } catch (err) { return res.status(500).json({ error: err.message }); }
    }
    if (typeof body.promptOnAdd === 'boolean') c.promptOnAdd = body.promptOnAdd;
    if (body.port !== undefined) c.port = body.port;
    if (body.connection && typeof body.connection === 'object') {
        if (!c.connection) c.connection = {};
        Object.assign(c.connection, body.connection);
        // Apply connection settings to live client
        if (c.connection.maxConns) client.maxConns = c.connection.maxConns;
    }
    if (typeof body.enableUpnp === 'boolean') c.enableUpnp = body.enableUpnp;
    if (typeof body.enableNatPmp === 'boolean') c.enableNatPmp = body.enableNatPmp;
    if (body.secure !== undefined) c.secure = body.secure;
    if (body.bandwidth && typeof body.bandwidth === 'object') {
        c.bandwidth = { ...c.bandwidth, ...body.bandwidth };
        const bw2 = c.bandwidth;
        client.throttleDownload((bw2.globalDl || 0) > 0 ? (bw2.globalDl || 0) * 1024 : -1);
        client.throttleUpload((bw2.globalUl || 0) > 0 ? (bw2.globalUl || 0) * 1024 : -1);
    }
    if (body.queue && typeof body.queue === 'object') c.queue = { ...c.queue, ...body.queue };
    if (body.categories && typeof body.categories === 'object') c.categories = body.categories;
    if (body.boost && typeof body.boost === 'object') {
        c.boost = { ...c.boost, ...body.boost };
    }
    if (body.schedule && typeof body.schedule === 'object') c.schedule = body.schedule;
    if (body.rss && typeof body.rss === 'object') c.rss = body.rss;
    if (body.search && typeof body.search === 'object') c.search = body.search;
    if (body.webhooks && typeof body.webhooks === 'object') c.webhooks = body.webhooks;
    if (body.ui && typeof body.ui === 'object') c.ui = body.ui;

    saveConfig();
    res.json(settingsResponse(c));
});

// Torrents
app.post('/api/torrents/add', async (req, res) => {
    try {
        let torrentId;
        if (req.files && req.files.file) {
            const uf = req.files.file;
            const dp = path.join(config.downloadPath, `${Date.now()}-${uf.name}`);
            await uf.mv(dp);
            torrentId = dp;
        } else if (req.body.input) {
            torrentId = req.body.input;
        } else {
            return res.status(400).json({ error: 'Provide magnet link or .torrent file' });
        }

        const result = await manager.addTorrent(torrentId, {
            downloadPath: req.body.downloadPath || config.downloadPath,
            paused: req.body.paused === true,
            label: req.body.label || '',
            category: req.body.category || '',
            strategy: req.body.strategy || 'sequential',
        });
        res.json({ success: true, ...result });
    } catch (error) {
        if (error.message === 'duplicate') return res.status(409).json({ error: 'Torrent already added.' });
        console.error('Add torrent error:', error);
        res.status(500).json({ error: `Failed to add torrent: ${error.message}` });
    }
});

app.post('/api/torrents/pause', (req, res) => {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'Invalid ids.' });
    ids.forEach(id => manager.pauseTorrent(id));
    res.json({ success: true });
});

app.post('/api/torrents/resume', (req, res) => {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'Invalid ids.' });
    ids.forEach(id => manager.resumeTorrent(id));
    res.json({ success: true });
});

app.post('/api/torrents/remove', (req, res) => {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'Invalid ids.' });
    ids.forEach(id => manager.removeTorrent(id));
    res.json({ success: true });
});

app.post('/api/torrents/boost', (req, res) => {
    const { ids, enabled } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'Invalid ids.' });
    ids.forEach(id => {
        if (enabled) manager.enableBoost(id);
        else manager.disableBoost(id);
    });
    res.json({ success: true });
});

app.post('/api/torrents/magnet', (req, res) => {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'Invalid ids.' });
    const magnets = ids.map(id => {
        const t = manager.getTorrent(id);
        return t && t._torrent && t._torrent.magnetURI ? { id, magnetURI: t._torrent.magnetURI } : null;
    }).filter(Boolean);
    res.json({ magnets });
});

app.post('/api/torrents/reannounce', (req, res) => {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'Invalid ids.' });
    ids.forEach(id => manager.reannounce(id));
    res.json({ success: true });
});

app.post('/api/torrents/label', (req, res) => {
    const { ids, label } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'Invalid ids.' });
    if (!config.labels) config.labels = {};
    ids.forEach(id => {
        if (manager.getTorrent(id)) {
            if (label) config.labels[id] = label;
            else delete config.labels[id];
            const t = manager.getTorrent(id);
            if (t) t.label = label || '';
        }
    });
    saveConfig();
    res.json({ success: true, labels: config.labels });
});

app.get('/api/torrents/labels', (req, res) => {
    res.json({ labels: config.labels || {} });
});

app.post('/api/torrents/speed-limit', (req, res) => {
    const { ids, limitKBps } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'Invalid ids.' });
    ids.forEach(id => manager.applySpeedLimit(id, limitKBps || 0));
    res.json({ success: true });
});

app.post('/api/torrents/strategy', (req, res) => {
    const { ids, strategy } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'Invalid ids.' });
    // Strategy can only be set on initial add, but we store preference
    ids.forEach(id => {
        const t = manager.getTorrent(id);
        if (t) t.strategy = strategy || 'sequential';
    });
    res.json({ success: true });
});

app.get('/api/torrents', (req, res) => {
    res.json(manager.getTorrents());
});

app.get('/api/torrents/:id/peers', (req, res) => {
    res.json({ peers: manager.getPeers(req.params.id) });
});

app.get('/api/torrents/:id/trackers', (req, res) => {
    res.json({ trackers: manager.getTrackers(req.params.id) });
});

app.post('/api/torrents/:id/files', (req, res) => {
    const { selections } = req.body;
    if (!selections) return res.status(400).json({ error: 'No selections' });
    manager.setFileSelection(req.params.id, selections);
    res.json({ success: true });
});

// Categories
app.get('/api/categories', (req, res) => {
    res.json({ categories: config.categories || {} });
});

app.post('/api/categories', (req, res) => {
    const { name, savePath } = req.body;
    if (!name) return res.status(400).json({ error: 'Category name required' });
    if (!config.categories) config.categories = {};
    config.categories[name] = { savePath: savePath || path.join(config.downloadPath, name), addedAt: Date.now() };
    if (!fs.existsSync(config.categories[name].savePath)) fs.mkdirSync(config.categories[name].savePath, { recursive: true });
    saveConfig();
    res.json({ success: true, categories: config.categories });
});

app.delete('/api/categories/:name', (req, res) => {
    if (config.categories) delete config.categories[req.params.name];
    saveConfig();
    res.json({ success: true });
});

// RSS
app.get('/api/rss/status', (req, res) => {
    res.json(getRSS().getStatus());
});

app.get('/api/rss/feeds', (req, res) => {
    res.json({ feeds: getRSS().getFeeds() });
});

app.post('/api/rss/feeds', async (req, res) => {
    try {
        await getRSS().addFeed(req.body.url);
        res.json({ success: true });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.delete('/api/rss/feeds', (req, res) => {
    getRSS().removeFeed(req.body.url);
    res.json({ success: true });
});

app.get('/api/rss/filters', (req, res) => {
    res.json({ filters: getRSS().getFilters() });
});

app.post('/api/rss/filters', (req, res) => {
    getRSS().addFilter(req.body);
    res.json({ success: true });
});

app.delete('/api/rss/filters/:index', (req, res) => {
    getRSS().removeFilter(parseInt(req.params.index));
    res.json({ success: true });
});

// Search
app.post('/api/search', async (req, res) => {
    try {
        const results = await search.search(req.body.query, req.body.indexer);
        res.json({ results });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/search/indexers', async (req, res) => {
    const indexers = await search.getIndexers();
    res.json({ indexers });
});

// Stats
app.get('/api/stats', (req, res) => {
    const torrents = manager.getTorrents();
    const stats = {
        totalTorrents: torrents.length,
        activeDownloads: torrents.filter(t => t.status === 'downloading' || t.status === 'waiting_metadata').length,
        activeSeeds: torrents.filter(t => t.status === 'seeding').length,
        paused: torrents.filter(t => t.status === 'paused').length,
        errored: torrents.filter(t => t.status === 'error').length,
        totalDownloaded: torrents.reduce((s, t) => s + (t.downloaded || 0), 0),
        totalUploaded: torrents.reduce((s, t) => s + (t.uploaded || 0), 0),
        globalDlSpeed: client.downloadSpeed || 0,
        globalUlSpeed: client.uploadSpeed || 0,
    };
    res.json(stats);
});

// Socket.io
io.on('connection', (socket) => {
    console.log('User connected');
    const list = manager.getTorrents();
    list.forEach(t => {
        socket.emit('torrent:status', { id: t.id, status: t.status, name: t.name });
        if (t.status === 'downloading' || t.status === 'waiting_metadata' || t.status === 'seeding') {
            socket.emit('torrent:progress', {
                id: t.id, progress: t.progress, speed: t.downloadSpeed,
                uploadSpeed: t.uploadSpeed, ratio: t.ratio || 0,
                eta: t.eta || null,
                boost: t.boost,
            });
        }
        if (t.files && t.files.length > 0) socket.emit('torrent:files', { id: t.id, files: t.files });
    });
    socket.on('disconnect', () => console.log('User disconnected'));
});

// Shutdown
const shutdown = () => {
    console.log('\nShutting down Nexus Torrent...');
    scheduler.stop();
    if (rssManager) rssManager.stop();
    manager.destroyAll();
    client.destroy();
    httpServer.close(() => process.exit(0));
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Start
const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, async () => {
    console.log(`Nexus Torrent running at http://localhost:${PORT}`);

    // Init queue engine
    manager.initQueue();

    // Restore torrents from session
    const restored = await manager.restoreSession(config.boost?.enabled);
    console.log(`Session restored: ${restored} torrents`);

    // Start services
    scheduler.start();
    getRSS().start();

    console.log('Services: queue, scheduler, RSS active');
});
