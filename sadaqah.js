
const $ = (id) => document.getElementById(id);

const API = "https://api.alquran.cloud/v1";



// القراء المطلوب عرضهم، وسيتم التأكد من توفرهم من المصدر
const desiredReciters = [
  {
    id: "ar.sudais",
    name: "عبدالرحمن السديس",
    aliases: ["abdul rahman al-sudais", "abdurrahmaan as-sudais"]
  },
  {
    id: "ar.mahermuaiqly",
    name: "ماهر المعيقلي",
    aliases: ["maher al-muaiqly", "maher muaiqly"]
  },
  {
  id: "ar.yasseraldossari",
  name: "ياسر الدوسري",
  aliases: [
    "yasser al-dosari",
    "yasser aldossari",
    "yasser al-dossari",
    "yasser al-dossary",
    "yasser aldosari"
  ]
},
  {
    id: "ar.alafasy",
    name: "مشاري العفاسي",
    aliases: ["mishary rashid alafasy", "mishary alafasy"]
  },
  {
    id: "ar.abdulbasit",
    name: "عبدالباسط عبدالصمد",
    aliases: ["abdul basit abdul samad", "abdulbasit"]
  }
];

let reciterNames = {};

let surahs = [];
let currentAyahs = [];
let currentAyahIndex = 0;
let currentMode = "surah";
let currentReaderNumber = 1;
let isPlaying = false;
let audioRequestId = 0;

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function toArabicDigits(value) {
  return String(value).replace(/\d/g, digit => "٠١٢٣٤٥٦٧٨٩"[Number(digit)]);
}

function setStatus(message) {
  $("playerStatus").textContent = message;
}

function getSelectedReciter() {
  return $("reciterSelect").value;
}

function getAyahAudioUrl(ayah) {
  return ayah.audio || ayah.audioSecondary?.[0] || "";
}

async function fetchJson(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("تعذّر الاتصال بمصدر القرآن.");
  }

  const result = await response.json();

  if (result.code !== 200 || !result.data) {
    throw new Error(result.status || "لم تصل البيانات المطلوبة.");
  }

  return result.data;
}

// دعاء اليوم
const duas = [
  "اللَّهُمَّ اغْفِرْ لِمَازِنَ بْنِ نَايِفٍ، وَارْحَمْهُ، وَعَافِهِ، وَاعْفُ عَنْهُ.",
  "اللَّهُمَّ اجْعَلْ قَبْرَ مَازِنَ بْنِ نَايِفٍ رَوْضَةً مِنْ رِيَاضِ الْجَنَّةِ.",
  "اللَّهُمَّ آنِسْ وَحْشَةَ مَازِنٍ، وَنَوِّرْ قَبْرَهُ، وَوَسِّعْ مُدْخَلَهُ.",
  "اللَّهُمَّ أَسْكِنْ مَازِنَ بْنَ نَايِفٍ فَسِيحَ جَنَّاتِكَ، وَاجْمَعْهُ بِالصَّالِحِينَ.",
  "اللَّهُمَّ اجْعَلْ مَا أَصَابَ مَازِنًا تَكْفِيرًا لِسَيِّئَاتِهِ، وَرِفْعَةً لِدَرَجَاتِهِ.",
  "اللَّهُمَّ أَبْدِلْ مَازِنًا دَارًا خَيْرًا مِنْ دَارِهِ، وَأَهْلًا خَيْرًا مِنْ أَهْلِهِ.",
  "اللَّهُمَّ اجْعَلْ مَازِنَ بْنَ نَايِفٍ مِنَ الْمُبَشَّرِينَ بِرَوْحٍ وَرَيْحَانٍ وَجَنَّةِ نَعِيمٍ.",
  "اللَّهُمَّ ارْفَعْ دَرَجَاتِ مَازِنٍ فِي الْمَهْدِيِّينَ، وَاخْلُفْهُ فِي عَقِبِهِ فِي الْغَابِرِينَ.",
  "اللَّهُمَّ اجْعَلْ ذِكْرَ مَازِنٍ فِي الدُّنْيَا طَيِّبًا، وَمَثْوَاهُ فِي الْآخِرَةِ جَنَّةً وَنَعِيمًا."
];

const dayNumber = Math.floor(
  Date.now() / (1000 * 60 * 60 * 24)
);

$("dailyDua").textContent = duas[dayNumber % duas.length];

// عداد الختمات المحلي
const storageKey = "sadaqah-quran-khatma-count";

let khatmaCount = Number.parseInt(
  localStorage.getItem(storageKey) || "0",
  10
);

if (!Number.isFinite(khatmaCount) || khatmaCount < 0) {
  khatmaCount = 0;
}

function renderCount() {
  $("khatmaCount").textContent = toArabicDigits(khatmaCount);
}

renderCount();

$("addKhatma").addEventListener("click", () => {
  khatmaCount += 1;

  localStorage.setItem(storageKey, String(khatmaCount));

  renderCount();
  showToast("تقبّل الله منك، وكتب الأجر للجميع.");
});

$("resetKhatma").addEventListener("click", () => {
  if (!confirm("هل تريد إعادة ضبط العداد على هذا الجهاز؟")) return;

  khatmaCount = 0;

  localStorage.setItem(storageKey, "0");

  renderCount();
  showToast("تمت إعادة ضبط العداد على هذا الجهاز.");
});

// تحميل قائمة القراء المتاحة من المصدر
function normalizeName(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

async function loadReciters() {
  const select = $("reciterSelect");

  try {
    const editions = await fetchJson(
      `${API}/edition?format=audio&language=ar`
    );

    const availableReciters = [];

    desiredReciters.forEach(reciter => {
      const exactMatch = editions.find(
        edition => edition.identifier === reciter.id
      );

      const nameMatch = editions.find(edition => {
        const editionName = normalizeName(edition.name);
        const englishName = normalizeName(edition.englishName);

        return reciter.aliases.some(alias => {
          const normalizedAlias = normalizeName(alias);

          return (
            editionName.includes(normalizedAlias) ||
            englishName.includes(normalizedAlias)
          );
        });
      });

      const match = exactMatch || nameMatch;

      if (match) {
        availableReciters.push({
          id: match.identifier,
          name: reciter.name
        });
      }
    });

    if (!availableReciters.length) {
      throw new Error("لم يتم العثور على القراء المطلوبين.");
    }

    reciterNames = {};

    select.replaceChildren();

    availableReciters.forEach(reciter => {
      reciterNames[reciter.id] = reciter.name;

      const option = document.createElement("option");
      option.value = reciter.id;
      option.textContent = reciter.name;

      select.appendChild(option);
    });

    const defaultReciter = availableReciters.find(
      reciter => reciter.id === "ar.sudais"
    );

    select.value = defaultReciter
      ? defaultReciter.id
      : availableReciters[0].id;

    setStatus(`القارئ المختار: ${reciterNames[select.value]}`);
  } catch (error) {
    console.error("Reciters loading error:", error);

    setStatus("تعذّر تحميل قائمة القراء.");
    showToast("تعذّر تحميل قائمة القراء من المصدر.");
  }
}

// فهرس السور
async function loadSurahList() {
  try {
    surahs = await fetchJson(`${API}/surah`);

    $("surahSelect").innerHTML = surahs.map(surah => `
      <option value="${surah.number}">
        ${toArabicDigits(surah.number)}. ${surah.name}
      </option>
    `).join("");

    $("surahSelect").value = "1";

    $("readerSubtitle").textContent =
      "اختر سورة أو جزءًا لبدء القراءة.";
  } catch (error) {
    $("surahSelect").innerHTML =
      '<option value="">تعذّر تحميل الفهرس</option>';

    showToast("تعذّر تحميل فهرس السور. تحققي من اتصال الإنترنت.");
  }
}

// فهرس الأجزاء
function buildJuzList() {
  $("juzSelect").innerHTML = Array.from(
    { length: 30 },
    (_, index) => {
      const number = index + 1;

      return `
        <option value="${number}">
          الجزء ${toArabicDigits(number)}
        </option>
      `;
    }
  ).join("");
}

function setReaderMode(mode) {
  currentMode = mode;

  const isSurah = mode === "surah";

  $("surahSelect").hidden = !isSurah;
  $("surahSelect").style.display = isSurah ? "" : "none";
  $("readerSelectLabel").hidden = !isSurah;

  $("juzSelect").hidden = isSurah;
  $("juzSelect").style.display = isSurah ? "none" : "";
  $("juzSelectLabel").hidden = isSurah;

  $("surahTab").classList.toggle("active", isSurah);
  $("juzTab").classList.toggle("active", !isSurah);
}

$("surahTab").addEventListener("click", async () => {
  setReaderMode("surah");
  await loadSelectedReader();
});

$("juzTab").addEventListener("click", async () => {
  setReaderMode("juz");
  await loadSelectedReader();
});

buildJuzList();

// عرض الآيات
function renderAyahs(ayahs) {
  const container = $("quranText");

  if (!ayahs.length) {
    container.innerHTML =
      '<p class="reader-placeholder">لا توجد آيات للعرض.</p>';
    return;
  }

  container.innerHTML = ayahs.map(ayah => `
    <span class="ayah" id="ayah-${ayah.number}">
      ${ayah.text}
      <span class="ayah-number">
        ${toArabicDigits(ayah.numberInSurah || ayah.number)}
      </span>
    </span>
  `).join(" ");

  $("readerPosition").textContent =
    `${toArabicDigits(ayahs.length)} آية`;
}

// تحميل سورة
async function loadSurah(number) {
  stopAudio();

  currentAyahs = [];
  currentAyahIndex = 0;

  $("quranText").innerHTML =
    '<p class="reader-placeholder">جارٍ تحميل الآيات...</p>';

  $("readerTitle").textContent = "جارٍ تحميل السورة";
  $("readerSubtitle").textContent = "يرجى الانتظار.";

  try {
    const data = await fetchJson(
      `${API}/surah/${number}/quran-uthmani`
    );

    currentAyahs = data.ayahs;
    currentReaderNumber = Number(number);
    currentAyahIndex = 0;

    $("readerTitle").textContent = data.name;

    $("readerSubtitle").textContent =
      `${data.englishName} — ${
        data.revelationType === "Meccan" ? "مكية" : "مدنية"
      } — ${toArabicDigits(data.numberOfAyahs)} آية`;

    renderAyahs(currentAyahs);
    updateReaderNavigation();

    $("audioProgressText").textContent = "جاهز للتشغيل";

    return true;
  } catch (error) {
    $("quranText").innerHTML =
      '<p class="reader-placeholder">تعذّر تحميل السورة. حاولي مرة أخرى.</p>';

    showToast("حدث خطأ أثناء تحميل السورة.");

    return false;
  }
}

// تحميل جزء
async function loadJuz(number) {
  stopAudio();

  currentAyahs = [];
  currentAyahIndex = 0;

  $("quranText").innerHTML =
    '<p class="reader-placeholder">جارٍ تحميل الجزء...</p>';

  $("readerTitle").textContent = "جارٍ تحميل الجزء";
  $("readerSubtitle").textContent = "يرجى الانتظار.";

  try {
    const data = await fetchJson(
      `${API}/juz/${number}/quran-uthmani`
    );

    currentAyahs = data.ayahs;
    currentReaderNumber = Number(number);
    currentAyahIndex = 0;

    $("readerTitle").textContent =
      `الجزء ${toArabicDigits(number)}`;

    $("readerSubtitle").textContent =
      `${toArabicDigits(currentAyahs.length)} آية في هذا الجزء`;

    renderAyahs(currentAyahs);
    updateReaderNavigation();

    $("audioProgressText").textContent = "جاهز للتشغيل";

    return true;
  } catch (error) {
    $("quranText").innerHTML =
      '<p class="reader-placeholder">تعذّر تحميل الجزء. حاولي مرة أخرى.</p>';

    showToast("حدث خطأ أثناء تحميل الجزء.");

    return false;
  }
}

// زر عرض السورة أو الجزء
// تحميل السورة أو الجزء المختار تلقائيًا
async function loadSelectedReader() {
  if (currentMode === "surah") {
    const number = $("surahSelect").value;
    if (number) await loadSurah(number);
  } else {
    const number = $("juzSelect").value;
    if (number) await loadJuz(number);
  }
}

// التحميل عند تغيير السورة
$("surahSelect").addEventListener("change", async () => {
  if (currentMode === "surah") {
    await loadSelectedReader();
  }
});

// التحميل عند تغيير الجزء
$("juzSelect").addEventListener("change", async () => {
  if (currentMode === "juz") {
    await loadSelectedReader();
  }
});

// زر عرض
$("loadReader").addEventListener("click", loadSelectedReader);

// تحديث أزرار التنقل
function updateReaderNavigation() {
  $("readerPrevious").disabled = currentAyahIndex <= 0;

  $("readerNext").disabled =
    currentAyahIndex >= currentAyahs.length - 1;

  $("readerPosition").textContent =
    `الآية ${toArabicDigits(currentAyahIndex + 1)} من ${toArabicDigits(currentAyahs.length)}`;

  document.querySelectorAll(".ayah.current").forEach(item => {
    item.classList.remove("current");
  });

  const ayah = currentAyahs[currentAyahIndex];

  if (ayah) {
    const element = document.getElementById(`ayah-${ayah.number}`);

    if (element) element.classList.add("current");
  }
}

// التنقل بين الآيات في النص
function moveReader(direction) {
  if (!currentAyahs.length) return;

  const nextIndex = currentAyahIndex + direction;

  if (nextIndex < 0 || nextIndex >= currentAyahs.length) return;

  currentAyahIndex = nextIndex;

  updateReaderNavigation();

  const ayah = currentAyahs[currentAyahIndex];

  document.getElementById(`ayah-${ayah.number}`)?.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

$("readerPrevious").addEventListener("click", () => {
  moveReader(-1);
});

$("readerNext").addEventListener("click", () => {
  moveReader(1);
});

// مشغل التلاوة
const audio = $("quranAudio");

// تجهيز صوت الآية التالية مسبقًا
const audioPreloader = new Audio();

let prefetchedAudioKey = "";
let prefetchedAudioPromise = null;

function getAudioKey(ayah, reciter) {
  return `${ayah.number}-${reciter}`;
}

function prefetchNextAyah() {
  const nextAyah = currentAyahs[currentAyahIndex + 1];

  if (!nextAyah) return;

  const reciter = getSelectedReciter();
  const key = getAudioKey(nextAyah, reciter);

  if (prefetchedAudioKey === key) return;

  prefetchedAudioKey = key;

  prefetchedAudioPromise = fetchJson(
    `${API}/ayah/${nextAyah.number}/${reciter}`
  ).then(data => {
    if (prefetchedAudioKey !== key) return null;

    const url = getAyahAudioUrl(data);

    if (!url) {
      throw new Error("لم يتوفر تسجيل الآية التالية.");
    }

    audioPreloader.src = url;
    audioPreloader.load();

    return data;
  }).catch(error => {
    console.error("Audio preloading error:", error);

    if (prefetchedAudioKey === key) {
      prefetchedAudioKey = "";
      prefetchedAudioPromise = null;
    }

    return null;
  });
}

function stopAudio() {
  audioRequestId++;

  audio.pause();
  audio.removeAttribute("src");
  audio.load();

  audioPreloader.removeAttribute("src");
  audioPreloader.load();

  prefetchedAudioKey = "";
  prefetchedAudioPromise = null;

  isPlaying = false;

  $("playButton").textContent = "▶";

  $("playButton").setAttribute(
    "aria-label",
    "تشغيل التلاوة"
  );
}

// تشغيل الآية الحالية
async function playCurrentAyah() {
  if (!currentAyahs.length) {
    showToast("اختاري سورة أو جزءًا أولًا.");
    return;
  }

  const ayah = currentAyahs[currentAyahIndex];

  if (!ayah) return;

  $("nowPlayingTitle").textContent =
    `سورة ${ayah.surah?.name || "القرآن الكريم"}`;

  const requestId = ++audioRequestId;
  const reciter = getSelectedReciter();
  const key = getAudioKey(ayah, reciter);

  setStatus(
    `جارٍ تجهيز تلاوة ${reciterNames[reciter] || "القارئ"}...`
  );

  try {
    let audioData = null;

    if (
      prefetchedAudioKey === key &&
      prefetchedAudioPromise
    ) {
      audioData = await prefetchedAudioPromise;
    }

    if (requestId !== audioRequestId) return;

    if (!audioData) {
      audioData = await fetchJson(
        `${API}/ayah/${ayah.number}/${reciter}`
      );
    }

    if (requestId !== audioRequestId) return;

    prefetchedAudioKey = "";
    prefetchedAudioPromise = null;

    const audioUrl = getAyahAudioUrl(audioData);

    if (!audioUrl) {
      throw new Error("لم يتوفر تسجيل صوتي لهذه الآية.");
    }

    audio.src = audioUrl;
    audio.load();

    await audio.play();

    if (requestId !== audioRequestId) return;

    isPlaying = true;

    $("playButton").textContent = "Ⅱ";

    $("playButton").setAttribute(
      "aria-label",
      "إيقاف مؤقت"
    );

    setStatus(
      `${reciterNames[reciter]} — ${audioData.surah?.name || ""} — الآية ${toArabicDigits(audioData.numberInSurah)}`
    );

    updateReaderNavigation();

    document.getElementById(`ayah-${ayah.number}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    // نجهز الآية التالية أثناء تشغيل الحالية
    prefetchNextAyah();

  } catch (error) {
    if (requestId !== audioRequestId) return;

    isPlaying = false;

    $("playButton").textContent = "▶";

    setStatus("تعذّر تشغيل الآية.");

    showToast(
      error.message || "تحققي من اتصال الإنترنت أو اختاري قارئًا آخر."
    );
  }
}

// الانتقال إلى السورة التالية
async function playNextSurah() {
  if (currentReaderNumber >= 114) {
    isPlaying = false;

    $("playButton").textContent = "▶";

    setStatus("اكتملت تلاوة القرآن الكريم.");

    $("audioProgressText").textContent = "اكتملت التلاوة";

    showToast("اكتملت تلاوة المصحف. تقبّل الله.");

    return;
  }

  const nextSurahNumber = currentReaderNumber + 1;

  $("surahSelect").value = String(nextSurahNumber);

  const loaded = await loadSurah(nextSurahNumber);

  if (!loaded) {
    setStatus("تعذّر تحميل السورة التالية.");

    showToast("توقفت التلاوة بسبب تعذّر تحميل السورة التالية.");

    return;
  }

  currentAyahIndex = 0;

  updateReaderNavigation();

  await playCurrentAyah();
}

// زر التشغيل والإيقاف المؤقت
$("playButton").addEventListener("click", async () => {
  if (!currentAyahs.length) {
    let loaded = false;

    if (currentMode === "surah") {
      loaded = await loadSurah($("surahSelect").value || 1);
    } else {
      loaded = await loadJuz($("juzSelect").value || 1);
    }

    if (!loaded) return;
  }

  if (isPlaying && !audio.paused) {
    audio.pause();

    isPlaying = false;

    $("playButton").textContent = "▶";

    $("playButton").setAttribute(
      "aria-label",
      "استئناف التلاوة"
    );

    setStatus("التلاوة متوقفة مؤقتًا.");

    return;
  }

  if (audio.src && audio.paused && audio.currentTime > 0) {
    try {
      await audio.play();

      isPlaying = true;

      $("playButton").textContent = "Ⅱ";

      $("playButton").setAttribute(
        "aria-label",
        "إيقاف مؤقت"
      );

      setStatus("التلاوة مستمرة.");

      return;
    } catch (error) {
      // إذا تعذّر الاستئناف، نطلب الآية من المصدر مجددًا.
    }
  }

  await playCurrentAyah();
});

// عند انتهاء الآية
audio.addEventListener("ended", async () => {
  isPlaying = false;

  $("playButton").textContent = "▶";

  // الانتقال إلى الآية التالية داخل المقطع
  if (currentAyahIndex < currentAyahs.length - 1) {
    currentAyahIndex++;

    updateReaderNavigation();

    await playCurrentAyah();

    return;
  }

  // إذا كان الاختيار سورة، ننتقل للسورة التالية
  if (currentMode === "surah") {
    await playNextSurah();

    return;
  }

  // إذا كان الاختيار جزءًا، تنتهي التلاوة عند نهايته
  setStatus("انتهت تلاوة الجزء المحدد.");

  $("audioProgressText").textContent = "انتهت التلاوة";

  showToast("انتهت تلاوة الجزء. تقبّل الله.");
});

// تحديث وقت التلاوة
audio.addEventListener("timeupdate", () => {
  if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
    return;
  }

  const current = Math.floor(audio.currentTime);
  const total = Math.floor(audio.duration);

  $("audioProgressText").textContent =
    `${toArabicDigits(current)} / ${toArabicDigits(total)} ثانية`;
});

// زر الآية التالية في المشغل
$("nextAyah").addEventListener("click", async () => {
  if (!currentAyahs.length) return;

  if (currentAyahIndex < currentAyahs.length - 1) {
    currentAyahIndex++;

    updateReaderNavigation();

    await playCurrentAyah();
  } else if (currentMode === "surah") {
    await playNextSurah();
  } else {
    showToast("وصلتِ إلى نهاية الجزء المحدد.");
  }
});

// زر الآية السابقة في المشغل
$("previousAyah").addEventListener("click", async () => {
  if (currentAyahIndex > 0) {
    currentAyahIndex--;

    updateReaderNavigation();

    await playCurrentAyah();
  } else if (currentMode === "surah" && currentReaderNumber > 1) {
    const previousSurahNumber = currentReaderNumber - 1;

    $("surahSelect").value = String(previousSurahNumber);

    const loaded = await loadSurah(previousSurahNumber);

    if (loaded) {
      currentAyahIndex = currentAyahs.length - 1;

      updateReaderNavigation();

      await playCurrentAyah();
    }
  } else {
    showToast("هذه بداية المصحف.");
  }
});

// تغيير القارئ
$("reciterSelect").addEventListener("change", async () => {
  const wasPlaying = isPlaying && !audio.paused;

  stopAudio();

  const name = reciterNames[getSelectedReciter()];

  setStatus(`القارئ المختار: ${name || "القارئ"}`);

  if (wasPlaying) {
    await playCurrentAyah();
  }
});

// مشاركة الموقع
$("shareButton").addEventListener("click", async () => {
  const shareData = {
    title: "صدقة جارية عن مازن بن نايف",
    text: "قرآن يُتلى ودعاء يُرجى. نسأل الله أن يرحم مازن بن نايف ويغفر له.",
    url: window.location.href
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
    } else if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(window.location.href);

      showToast("تم نسخ رابط الموقع.");
    } else {
      showToast("انسخي رابط الموقع من شريط المتصفح لمشاركته.");
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      showToast("تعذّرت المشاركة من هذا المتصفح.");
    }
  }
});

// قائمة الجوال
$("menuToggle").addEventListener("click", () => {
  const nav = document.querySelector(".main-nav");

  const isOpen = nav.classList.toggle("open");

  $("menuToggle").setAttribute(
    "aria-expanded",
    String(isOpen)
  );
});

document.querySelectorAll(".main-nav a").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelector(".main-nav").classList.remove("open");

    $("menuToggle").setAttribute(
      "aria-expanded",
      "false"
    );
  });
});

// بدء تحميل الفهارس
loadSurahList();
loadReciters();
