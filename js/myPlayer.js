'use strict';

////////////////////////
var myAudio = document.getElementById("myAudio");
var volInfo = document.getElementById("volInfo");
var volRangeBar = document.getElementById("volRangeBar");
var volMuted = document.getElementById("volMuted");
var btnPlay = document.getElementById("btnPlay");
var musicList = document.getElementById("musicList");
var timeInfo = document.getElementById("timeInfo");
setVolume();

//////////////////////////


//時間格式
function getTimeFormat(t) {
    var min = parseInt(t.toFixed(0) / 60);
    var sec = parseInt(t.toFixed(0) % 60);

    min = min < 10 ? "0" + min : min;
    sec = sec < 10 ? "0" + sec : sec;

    return min + ":" + sec;
}

//取得歌取播放狀態
function getStatus() {
    timeInfo.innerHTML = getTimeFormat(myAudio.currentTime) + "/" + getTimeFormat(myAudio.duration);

    //歌曲播完了且為最後一首歌
    if (myAudio.currentTime == myAudio.duration) {
        if (musicList.length == musicList.selectedIndex + 1) {
            clearInterval(musicTimeInterval);
            stopMusic();
        }
        else {
            changeMusic(1);
        }

    }

}




//音量調整
function setVolume() {
    //audio volume  0~1 的小數

    myAudio.volume = volRangeBar.value / volRangeBar.max;
    volInfo.innerText = volRangeBar.value;
    console.log(myAudio.volume)
    volRangeBar.style.backgroundImage = `linear-gradient(to right, #7c3aed ${volRangeBar.value - 0}%, rgb(224, 224, 224) ${volRangeBar.value - 0}%)`;

    if (myAudio.volume === 0) {
        myAudio.muted = true;
        volMuted.className = "fa-solid fa-volume-xmark";

    }
    else {
        myAudio.muted = false;
        volMuted.className = "fa-solid fa-volume-high";
    }


}


//快轉倒轉
function changeTime(n) {

    myAudio.currentTime += n;

}

//設定靜音
function setMuted() {
    volMuted.className = myAudio.muted ? "fa-solid fa-volume-high" : "fa-solid fa-volume-xmark";
    myAudio.muted = !myAudio.muted;

}


//歌曲切換(直接選歌及上一首下一首)
musicList.addEventListener("click", function () {
    changeMusic(0);

});

function changeMusic(i) {

    console.log(musicList.selectedIndex);

    var index = musicList.selectedIndex += i;  //下一首或上一首或直接點選的那首

    musicList.children[index].seleted = true;
    myAudio.src = musicList.children[index].value;

    myAudio.onloadeddata = playMusic;  //等歌曲載入完畢後再播放音樂



}

// Drag & Drop 新增歌曲
musicList.addEventListener("dragover", function (e) {
    e.preventDefault();
    musicList.classList.add("dragover");
});

musicList.addEventListener("dragleave", function () {
    musicList.classList.remove("dragover");
});

musicList.addEventListener("drop", function (e) {
    e.preventDefault();
    musicList.classList.remove("dragover");

    var files = e.dataTransfer.files;
    //console.log(files);

    for (var i = 0; i < files.length; i++) {
        var file = files[i];
        console.log(file);
        if (file.type.startsWith("audio/")) {
            // var url = URL.createObjectURL(file);

            var option = document.createElement("option");
            option.value = "music/" + file.name;
            option.textContent = file.name.replace(/\.[^.]+$/, "");
            musicList.appendChild(option);
        }
    }
});


var musicTimeInterval;
//播放音樂
function playMusic() {
    myAudio.play();
    btnPlay.className = "fa-solid fa-pause";
    btnPlay.onclick = pauseMusic;
    musicTimeInterval = setInterval(getStatus, 1000);

    //console.log(musicTimeInterval);
}

//停止音樂
//音樂要停下來 且 時間歸零
function stopMusic() {
    pauseMusic();
    myAudio.currentTime = 0;
    clearInterval(musicTimeInterval);
}

//暫停音樂
function pauseMusic() {
    myAudio.pause();
    btnPlay.className = "fa-solid fa-play";
    btnPlay.onclick = playMusic;
    clearInterval(musicTimeInterval);
}
