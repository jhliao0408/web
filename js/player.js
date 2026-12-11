/**
 * Music Player - player.js
 * 結構化設計：函數化、參數化，純 JavaScript，無外部框架依賴
 */

'use strict';

/* =============================================
   全域設定 (Configuration)
   ============================================= */
const PLAYER_CONFIG = {
    seekSeconds:  10,    // 快轉/倒轉秒數
    defaultVolume: 0.7,  // 預設音量 0~1
};

/* =============================================
   曲目清單 (Track List)
   ============================================= */
const TRACKS = [
    { title: 'Airball',  artist: 'Background Music', src: 'music/airball.mp3',  emoji: '🏀' },
    { title: 'Elysees',  artist: 'Background Music', src: 'music/elysees.mp3',  emoji: '🌸' },
    { title: 'Moon',     artist: 'Background Music', src: 'music/moon.mp3',     emoji: '🌙' },
    { title: 'Nothing',  artist: 'Background Music', src: 'music/nothing.mp3',  emoji: '🎵' },
    { title: 'Rain',     artist: 'Background Music', src: 'music/rain.mp3',     emoji: '🌧️' },
    { title: 'Travel',   artist: 'Background Music', src: 'music/travel.mp3',   emoji: '✈️' },
];

/* =============================================
   播放器狀態 (Player State)
   ============================================= */
const playerState = {
    currentIndex:   0,
    isPlaying:      false,
    isPaused:       false,
    isMuted:        false,
    volume:         PLAYER_CONFIG.defaultVolume,
    prevVolume:     PLAYER_CONFIG.defaultVolume,
    isDragging:     false,
};

/* =============================================
   DOM 元素參考 (DOM References)
   ============================================= */
let audio;
let el; // 統一存放所有 DOM 元素

/**
 * 初始化 DOM 元素參考，避免重複查詢
 */
function initDOMReferences() {
    audio = new Audio();

    el = {
        albumArt:          document.getElementById('albumArt'),
        trackTitle:        document.getElementById('trackTitle'),
        trackArtist:       document.getElementById('trackArtist'),
        infoStatus:        document.getElementById('infoStatus'),
        infoTrack:         document.getElementById('infoTrack'),
        infoTime:          document.getElementById('infoTime'),
        timeElapsed:       document.getElementById('timeElapsed'),
        timeTotal:         document.getElementById('timeTotal'),
        progressContainer: document.getElementById('progressContainer'),
        progressBar:       document.getElementById('progressBar'),
        progressThumb:     document.getElementById('progressThumb'),
        btnPlay:           document.getElementById('btnPlay'),
        btnStop:           document.getElementById('btnStop'),
        btnPrev:           document.getElementById('btnPrev'),
        btnNext:           document.getElementById('btnNext'),
        btnRewind:         document.getElementById('btnRewind'),
        btnForward:        document.getElementById('btnForward'),
        volumeSlider:      document.getElementById('volumeSlider'),
        volumeValue:       document.getElementById('volumeValue'),
        volumeIcon:        document.getElementById('volumeIcon'),
        trackList:         document.getElementById('trackList'),
    };
}

/* =============================================
   工具函式 (Utility Functions)
   ============================================= */

/**
 * 將秒數格式化為 m:ss 字串
 * @param {number} seconds
 * @returns {string}
 */
function formatTime(seconds) {
    if (isNaN(seconds) || !isFinite(seconds) || seconds < 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * 限制數值在指定範圍內
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

/* =============================================
   狀態看板更新 (Info Board)
   ============================================= */

/**
 * 更新右下角資訊看板的所有欄位
 */
function updateInfoBoard() {
    const { isPlaying, isPaused, currentIndex } = playerState;

    let statusText  = 'STOPPED';
    let statusClass = 'status-stopped';

    if (isPlaying) {
        statusText  = 'PLAYING';
        statusClass = 'status-playing';
    } else if (isPaused) {
        statusText  = 'PAUSED';
        statusClass = 'status-paused';
    }

    el.infoStatus.textContent  = statusText;
    el.infoStatus.className    = `info-value ${statusClass}`;
    el.infoTrack.textContent   = `${currentIndex + 1} / ${TRACKS.length}`;
    el.infoTime.textContent    = formatTime(audio.currentTime);
}

/* =============================================
   進度條更新 (Progress Bar)
   ============================================= */

/**
 * 根據目前播放時間更新進度條 UI
 */
function updateProgress() {
    if (!audio.duration) return;

    const percent = (audio.currentTime / audio.duration) * 100;
    el.progressBar.style.width  = `${percent}%`;
    el.progressThumb.style.left = `${percent}%`;
    el.timeElapsed.textContent  = formatTime(audio.currentTime);
    el.timeTotal.textContent    = formatTime(audio.duration);
    updateInfoBoard();
}

/**
 * 依點擊或拖曳位置計算播放進度並跳轉
 * @param {MouseEvent|Touch} event
 */
function seekToPosition(event) {
    const rect    = el.progressContainer.getBoundingClientRect();
    const clickX  = event.clientX - rect.left;
    const percent = clamp(clickX / rect.width, 0, 1);

    if (audio.duration) {
        audio.currentTime = percent * audio.duration;
        updateProgress();
    }
}

/* =============================================
   曲目載入與顯示 (Track Loading)
   ============================================= */

/**
 * 載入指定索引的曲目並更新 UI
 * @param {number} index - 曲目索引
 */
function loadTrack(index) {
    const track = TRACKS[index];
    if (!track) return;

    playerState.currentIndex = index;

    audio.src    = track.src;
    audio.volume = playerState.volume;

    el.trackTitle.textContent  = track.title;
    el.trackArtist.textContent = track.artist;
    el.albumArt.textContent    = track.emoji;

    // 重置進度條與時間
    el.progressBar.style.width  = '0%';
    el.progressThumb.style.left = '0%';
    el.timeElapsed.textContent  = '0:00';
    el.timeTotal.textContent    = '0:00';

    updateTrackListUI(index);
    updateInfoBoard();
}

/* =============================================
   播放清單 UI (Track List UI)
   ============================================= */

/**
 * 更新播放清單中的 active / playing 狀態
 * @param {number} activeIndex
 */
function updateTrackListUI(activeIndex) {
    const items = el.trackList.querySelectorAll('.track-item');
    items.forEach((item, i) => {
        item.classList.toggle('active',  i === activeIndex);
        item.classList.toggle('playing', i === activeIndex && playerState.isPlaying);
    });
}

/**
 * 建立播放清單 HTML 並綁定點擊事件
 */
function buildTrackList() {
    el.trackList.innerHTML = '';

    TRACKS.forEach((track, index) => {
        const item = document.createElement('div');
        item.className   = 'track-item';
        item.dataset.index = index;

        item.innerHTML = `
            <span class="track-num">${(index + 1).toString().padStart(2, '0')}</span>
            <div class="track-details">
                <div class="track-name">${track.title}</div>
            </div>
            <span class="track-dur" id="dur-${index}">--:--</span>
            <div class="playing-indicator" aria-hidden="true">
                <div class="bar"></div>
                <div class="bar"></div>
                <div class="bar"></div>
            </div>`;

        item.addEventListener('click', () => selectTrack(index));
        el.trackList.appendChild(item);
    });
}

/**
 * 預先載入各曲目 metadata 以顯示時長
 */
function preloadTrackDurations() {
    TRACKS.forEach((track, index) => {
        const tmp = new Audio();
        tmp.preload = 'metadata';
        tmp.addEventListener('loadedmetadata', () => {
            const durEl = document.getElementById(`dur-${index}`);
            if (durEl) durEl.textContent = formatTime(tmp.duration);
        });
        tmp.src = track.src;
    });
}

/* =============================================
   播放控制 (Playback Controls)
   ============================================= */

/**
 * 播放目前曲目
 */
function playTrack() {
    audio.play()
        .then(() => {
            playerState.isPlaying = true;
            playerState.isPaused  = false;

            el.btnPlay.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><!--!Font Awesome Free v7.2.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2026 Fonticons, Inc.--><path d="M176 96C149.5 96 128 117.5 128 144L128 496C128 522.5 149.5 544 176 544L240 544C266.5 544 288 522.5 288 496L288 144C288 117.5 266.5 96 240 96L176 96zM400 96C373.5 96 352 117.5 352 144L352 496C352 522.5 373.5 544 400 544L464 544C490.5 544 512 522.5 512 496L512 144C512 117.5 490.5 96 464 96L400 96z"/></svg>';
            el.btnPlay.title     = '暫停';
            el.albumArt.classList.add('rotating');
            updateTrackListUI(playerState.currentIndex);
            updateInfoBoard();
        })
        .catch(err => console.warn('播放失敗:', err));
}

/**
 * 暫停目前曲目
 */
function pauseTrack() {
    audio.pause();
    playerState.isPlaying = false;
    playerState.isPaused  = true;

    el.btnPlay.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><!--!Font Awesome Free v7.2.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2026 Fonticons, Inc.--><path d="M187.2 100.9C174.8 94.1 159.8 94.4 147.6 101.6C135.4 108.8 128 121.9 128 136L128 504C128 518.1 135.5 531.2 147.6 538.4C159.7 545.6 174.8 545.9 187.2 539.1L523.2 355.1C536 348.1 544 334.6 544 320C544 305.4 536 291.9 523.2 284.9L187.2 100.9z"/></svg>';
    el.btnPlay.title     = '播放';
    el.albumArt.classList.remove('rotating');
    updateTrackListUI(playerState.currentIndex);
    updateInfoBoard();
}

/**
 * 停止播放並回到起始位置
 */
function stopTrack() {
    audio.pause();
    audio.currentTime = 0;
    playerState.isPlaying = false;
    playerState.isPaused  = false;

    el.btnPlay.innerHTML       = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><!--!Font Awesome Free v7.2.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2026 Fonticons, Inc.--><path d="M187.2 100.9C174.8 94.1 159.8 94.4 147.6 101.6C135.4 108.8 128 121.9 128 136L128 504C128 518.1 135.5 531.2 147.6 538.4C159.7 545.6 174.8 545.9 187.2 539.1L523.2 355.1C536 348.1 544 334.6 544 320C544 305.4 536 291.9 523.2 284.9L187.2 100.9z"/></svg>';
    el.btnPlay.title           = '播放';
    el.albumArt.classList.remove('rotating');
    el.progressBar.style.width  = '0%';
    el.progressThumb.style.left = '0%';
    el.timeElapsed.textContent  = '0:00';
    updateTrackListUI(playerState.currentIndex);
    updateInfoBoard();
}

/**
 * 切換播放 / 暫停狀態
 */
function togglePlayPause() {
    if (playerState.isPlaying) {
        pauseTrack();
    } else {
        playTrack();
    }
}

/**
 * 切換至下一首曲目
 */
function nextTrack() {
    const nextIndex  = (playerState.currentIndex + 1) % TRACKS.length;
    const wasPlaying = playerState.isPlaying;
    stopTrack();
    loadTrack(nextIndex);
    if (wasPlaying) playTrack();
}

/**
 * 切換至上一首曲目
 * 若目前播放已超過 3 秒則重頭播放，否則回到前一首
 */
function prevTrack() {
    if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
    }
    const prevIndex  = (playerState.currentIndex - 1 + TRACKS.length) % TRACKS.length;
    const wasPlaying = playerState.isPlaying;
    stopTrack();
    loadTrack(prevIndex);
    if (wasPlaying) playTrack();
}

/**
 * 快轉指定秒數
 * @param {number} seconds - 快轉秒數，預設使用 PLAYER_CONFIG.seekSeconds
 */
function fastForward(seconds) {
    const secs = seconds !== undefined ? seconds : PLAYER_CONFIG.seekSeconds;
    audio.currentTime = clamp(audio.currentTime + secs, 0, audio.duration || 0);
    updateProgress();
}

/**
 * 倒轉指定秒數
 * @param {number} seconds - 倒轉秒數，預設使用 PLAYER_CONFIG.seekSeconds
 */
function rewind(seconds) {
    const secs = seconds !== undefined ? seconds : PLAYER_CONFIG.seekSeconds;
    audio.currentTime = clamp(audio.currentTime - secs, 0, audio.duration || 0);
    updateProgress();
}

/**
 * 直接選擇曲目並開始播放
 * @param {number} index - 曲目索引
 */
function selectTrack(index) {
    stopTrack();
    loadTrack(index);
    playTrack();
}

/* =============================================
   音量控制 (Volume Control)
   ============================================= */

/**
 * 設定音量並更新相關 UI
 * @param {number} value - 音量值 0~1
 */
function setVolume(value) {
    const vol = clamp(value, 0, 1);
    playerState.volume = vol;
    audio.volume       = vol;

    el.volumeSlider.value   = vol;
    el.volumeValue.textContent = `${Math.round(vol * 100)}%`;

    // 更新音量圖示
    if (vol === 0) {
        el.volumeIcon.textContent = '🔇';
        playerState.isMuted = true;
    } else if (vol < 0.35) {
        el.volumeIcon.textContent = '🔈';
        playerState.isMuted = false;
    } else if (vol < 0.7) {
        el.volumeIcon.textContent = '🔉';
        playerState.isMuted = false;
    } else {
        el.volumeIcon.textContent = '🔊';
        playerState.isMuted = false;
    }

    // 動態更新滑桿填充顏色
    const pct = vol * 100;
    el.volumeSlider.style.background =
        `linear-gradient(to right, #7c3aed ${pct}%, rgba(255,255,255,0.1) ${pct}%)`;
}

/**
 * 切換靜音 / 恢復音量
 */
function toggleMute() {
    if (playerState.isMuted || playerState.volume === 0) {
        setVolume(playerState.prevVolume || PLAYER_CONFIG.defaultVolume);
    } else {
        playerState.prevVolume = playerState.volume;
        setVolume(0);
    }
}

/* =============================================
   事件綁定 (Event Binding)
   ============================================= */

/**
 * 綁定所有 UI 互動事件
 */
function bindEvents() {
    // --- 播放控制按鈕 ---
    el.btnPlay.addEventListener('click',   togglePlayPause);
    el.btnStop.addEventListener('click',   stopTrack);
    el.btnPrev.addEventListener('click',   prevTrack);
    el.btnNext.addEventListener('click',   nextTrack);
    el.btnRewind.addEventListener('click', () => rewind());
    el.btnForward.addEventListener('click', () => fastForward());

    // --- 音量滑桿 ---
    el.volumeSlider.addEventListener('input', (e) => setVolume(parseFloat(e.target.value)));
    el.volumeIcon.addEventListener('click', toggleMute);

    // --- 進度條：點擊 ---
    el.progressContainer.addEventListener('mousedown', onProgressMouseDown);
    document.addEventListener('mousemove',  onProgressMouseMove);
    document.addEventListener('mouseup',    onProgressMouseUp);

    // --- 進度條：觸控支援 ---
    el.progressContainer.addEventListener('touchstart', onProgressTouchStart, { passive: true });
    document.addEventListener('touchmove',  onProgressTouchMove, { passive: true });
    document.addEventListener('touchend',   onProgressTouchEnd);

    // --- Audio 事件 ---
    audio.addEventListener('timeupdate',    updateProgress);
    audio.addEventListener('loadedmetadata', () => {
        el.timeTotal.textContent = formatTime(audio.duration);
    });
    audio.addEventListener('ended', nextTrack);

    // --- 鍵盤捷徑 ---
    document.addEventListener('keydown', handleKeyboard);
}

/* ---- 進度條拖曳 (Mouse) ---- */
function onProgressMouseDown(e) {
    playerState.isDragging = true;
    el.progressContainer.classList.add('dragging');
    seekToPosition(e);
}

function onProgressMouseMove(e) {
    if (playerState.isDragging) seekToPosition(e);
}

function onProgressMouseUp() {
    playerState.isDragging = false;
    el.progressContainer.classList.remove('dragging');
}

/* ---- 進度條拖曳 (Touch) ---- */
function onProgressTouchStart(e) {
    playerState.isDragging = true;
    el.progressContainer.classList.add('dragging');
    seekToPosition(e.touches[0]);
}

function onProgressTouchMove(e) {
    if (playerState.isDragging) seekToPosition(e.touches[0]);
}

function onProgressTouchEnd() {
    playerState.isDragging = false;
    el.progressContainer.classList.remove('dragging');
}

/* =============================================
   鍵盤捷徑 (Keyboard Shortcuts)
   ============================================= */

/**
 * 處理鍵盤快捷鍵操作
 * @param {KeyboardEvent} e
 */
function handleKeyboard(e) {
    if (e.target.tagName === 'INPUT') return; // 忽略輸入框內的按鍵

    switch (e.code) {
        case 'Space':
            e.preventDefault();
            togglePlayPause();
            break;
        case 'ArrowRight':
            e.preventDefault();
            fastForward();
            break;
        case 'ArrowLeft':
            e.preventDefault();
            rewind();
            break;
        case 'ArrowUp':
            e.preventDefault();
            setVolume(playerState.volume + 0.1);
            break;
        case 'ArrowDown':
            e.preventDefault();
            setVolume(playerState.volume - 0.1);
            break;
        case 'KeyN':
            nextTrack();
            break;
        case 'KeyP':
            prevTrack();
            break;
        case 'KeyM':
            toggleMute();
            break;
    }
}

/* =============================================
   初始化 (Initialization)
   ============================================= */

/**
 * 播放器初始化進入點
 */
function initPlayer() {
    initDOMReferences();
    buildTrackList();
    loadTrack(0);
    setVolume(PLAYER_CONFIG.defaultVolume);
    bindEvents();
    preloadTrackDurations();
}

// DOM 載入完成後啟動播放器
document.addEventListener('DOMContentLoaded', initPlayer);
