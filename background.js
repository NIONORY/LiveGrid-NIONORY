const TWITCH_CLIENT_ID = 'aqx7mnoycwo13kmz0k2yocv84apwvc';
const TWITCH_CHANNEL = 'nionory';
const CHECK_INTERVAL = 1; // минут
const UPDATE_CHECK_INTERVAL = 60; // минут
const GITHUB_REPO = 'https://raw.githubusercontent.com/NIONORY/LiveGrid-NIONORY/main';

let twitchToken = null;
let wasLive = false;

// ── Проверка обновлений ──
async function checkForUpdates() {
    try {
        const res = await fetch(`${GITHUB_REPO}/extension/manifest.json`);
        if (!res.ok) return;
        const remoteManifest = await res.json();
        const localVersion = chrome.runtime.getManifest().version;
        
        if (remoteVersion > localVersion) {
            chrome.notifications.create('update_available', {
                type: 'basic',
                iconUrl: 'icons/icon128.png',
                title: '⬆️ Доступно обновление',
                message: `LiveGrid NIONORY ${remoteManifest.version} готов к установке`,
                buttons: [{ title: 'Обновить' }],
                priority: 2
            });
        }
    } catch (e) {
        console.log('Update check skipped:', e.message);
    }
}

// ── Twitch Auth ──
async function getTwitchToken() {
    const res = await fetch('https://nionory.ru/api/twitch-token');
    if (!res.ok) return null;
    const data = await res.json();
    twitchToken = data.token;
    return twitchToken;
}

// ── Проверка стрима ──
async function checkStream() {
    try {
        if (!twitchToken) await getTwitchToken();
        if (!twitchToken) return;

        const res = await fetch(
            `https://api.twitch.tv/helix/streams?user_login=${TWITCH_CHANNEL}`,
            { headers: { 'Client-ID': TWITCH_CLIENT_ID, 'Authorization': `Bearer ${twitchToken}` } }
        );
        if (res.status === 401) { twitchToken = null; return; }

        const data = await res.json();
        const isLive = data.data && data.data.length > 0;
        const { wasLivePrev } = await chrome.storage.local.get('wasLivePrev');

        if (isLive && !wasLivePrev) {
            const stream = data.data[0];
            chrome.notifications.create('stream_live', {
                type: 'basic',
                iconUrl: 'icons/icon128.png',
                title: '🔴 NIONORY в эфире!',
                message: stream.title || 'Стрим начался — заходи!',
                buttons: [{ title: 'Смотреть на Twitch' }],
                priority: 2
            });
        }
        await chrome.storage.local.set({ wasLivePrev: isLive });
    } catch (e) {
        console.error('Stream check error:', e);
    }
}

// ── Клик по уведомлению ──
chrome.notifications.onButtonClicked.addListener((id, btnIdx) => {
    if (id === 'stream_live') {
        chrome.tabs.create({ url: `https://www.twitch.tv/${TWITCH_CHANNEL}` });
        chrome.notifications.clear(id);
    }
    if (id === 'update_available') {
        chrome.tabs.create({ url: 'https://github.com/NIONORY/LiveGrid-NIONORY/releases' });
        chrome.notifications.clear(id);
    }
});

chrome.notifications.onClicked.addListener((id) => {
    if (id === 'stream_live') {
        chrome.tabs.create({ url: `https://www.twitch.tv/${TWITCH_CHANNEL}` });
    }
    chrome.notifications.clear(id);
});

// ── Alarms (периодические проверки) ──
chrome.alarms.create('checkStream', { periodInMinutes: CHECK_INTERVAL });
chrome.alarms.create('checkUpdates', { periodInMinutes: UPDATE_CHECK_INTERVAL });
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'checkStream') checkStream();
    if (alarm.name === 'checkUpdates') checkForUpdates();
});

// ── Push уведомления с сайта ──
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === 'SHOW_NOTIFICATION') {
        chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icons/icon128.png',
            title: msg.title,
            message: msg.body,
            priority: 2
        });
    }
    if (msg.type === 'GET_STATUS') {
        chrome.storage.local.get('wasLivePrev', (data) => {
            sendResponse({ isLive: data.wasLivePrev || false });
        });
        return true;
    }
});

// Первая проверка при старте
checkStream();
checkForUpdates();
