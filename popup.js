const TWITCH_CLIENT_ID = 'aqx7mnoycwo13kmz0k2yocv84apwvc';
const TWITCH_CHANNEL = 'nionory';

async function checkLiveStatus() {
    try {
        const { wasLivePrev } = await chrome.storage.local.get('wasLivePrev');
        const dot = document.getElementById('status-dot');
        const title = document.getElementById('status-title');
        const sub = document.getElementById('status-sub');
        const twitchBtn = document.getElementById('twitch-btn');

        if (wasLivePrev) {
            dot.className = 'status-dot live';
            title.textContent = 'NIONORY в эфире!';
            sub.textContent = 'Стрим идёт прямо сейчас';
            twitchBtn.style.background = '#ff0000';
        } else {
            dot.className = 'status-dot offline';
            title.textContent = 'Не в эфире';
            sub.textContent = 'Уведомим когда начнётся стрим';
        }
    } catch (e) {
        document.getElementById('status-title').textContent = 'Ошибка проверки';
    }
}

async function initNotifyBtn() {
    const btn = document.getElementById('notify-toggle');
    const lbl = document.getElementById('notify-label');
    const { notifyEnabled } = await chrome.storage.local.get('notifyEnabled');

    if (notifyEnabled) {
        btn.classList.add('on');
        lbl.textContent = 'Уведомления включены ✓';
    }

    btn.addEventListener('click', async () => {
        const { notifyEnabled } = await chrome.storage.local.get('notifyEnabled');
        const newVal = !notifyEnabled;
        await chrome.storage.local.set({ notifyEnabled: newVal });
        if (newVal) {
            btn.classList.add('on');
            lbl.textContent = 'Уведомления включены ✓';
        } else {
            btn.classList.remove('on');
            lbl.textContent = 'Включить уведомления';
        }
    });
}

checkLiveStatus();
initNotifyBtn();
