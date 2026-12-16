document.addEventListener('DOMContentLoaded', () => {
  // PWA Setup
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => console.log('SW registered!', reg))
      .catch(err => console.error('SW register failed', err));
  }

  // --- Constants & State ---
  const SOURCE_NAMES = {
    'trthaber.com': 'TRT Haber',
    'haberturk.com': 'Habertürk',
    'ntv.com.tr': 'NTV',
    'ntvspor.net': 'NTV Spor',
    'feeds.bbci.co.uk': 'BBC Türkçe',
    'bbc.com': 'BBC Türkçe',
    'hurriyet.com.tr': 'Hürriyet',
    'cumhuriyet.com.tr': 'Cumhuriyet',
    'birgun.net': 'BirGün',
    'sozcu.com.tr': 'Sözcü',
    'tr.euronews.com': 'Euronews',
    'cnnturk.com': 'CNN Türk',
    'sabah.com.tr': 'Sabah',
    'evrimagaci.org': 'Evrim Ağacı',
    'webtekno.com': 'Webtekno',
    'shiftdelete.net': 'ShiftDelete',
    'donanimhaber.com': 'DonanımHaber',
    'technopat.net': 'Technopat',
    'webrazzi.com': 'Webrazzi',
    'beyazperde.com': 'Beyazperde',
    'fotomac.com.tr': 'Fotomaç',
    'diken.com.tr': 'Diken'
  };

  const CATEGORIES = [
    {
      id: 'gundem', label: 'Gündem', theme: 'gundem',
      feeds: [
        'https://www.trthaber.com/gundem_articles.rss',
        'https://www.haberturk.com/rss/manset.xml',
        'https://www.ntv.com.tr/gundem.rss',
        'https://feeds.bbci.co.uk/turkce/rss.xml',
        'https://www.hurriyet.com.tr/rss/anasayfa',
        'https://www.cumhuriyet.com.tr/rss',
        'https://www.birgun.net/rss/home',
        'https://www.cnnturk.com/feed/rss/turkiye/news',
        'https://www.sozcu.com.tr/feeds-rss-category-gundem'
      ]
    },
    {
      id: 'ekonomi', label: 'Ekonomi', theme: 'ekonomi',
      feeds: [
        'https://www.trthaber.com/ekonomi_articles.rss',
        'https://www.haberturk.com/rss/ekonomi.xml',
        'https://www.ntv.com.tr/ekonomi.rss',
        'https://www.hurriyet.com.tr/rss/ekonomi',
        'https://www.cnnturk.com/feed/rss/ekonomi/news',
        'https://www.sabah.com.tr/rss/ekonomi.xml',
        'https://www.sozcu.com.tr/feeds-rss-category-ekonomi'
      ]
    },
    {
      id: 'spor', label: 'Spor', theme: 'spor',
      feeds: [
        'https://www.trthaber.com/spor_articles.rss',
        'https://www.ntvspor.net/rss/anasayfa',
        'https://www.haberturk.com/rss/spor.xml',
        'https://www.hurriyet.com.tr/rss/spor',
        'https://www.fotomac.com.tr/rss/anasayfa.xml',
        'https://www.cnnturk.com/feed/rss/spor/news',
        'https://www.sozcu.com.tr/feeds-rss-category-spor'
      ]
    },
    {
      id: 'teknoloji', label: 'Teknoloji', theme: 'teknoloji',
      feeds: [
        'https://www.webtekno.com/rss.xml',
        'https://shiftdelete.net/feed',
        'https://www.donanimhaber.com/rss/tum/',
        'https://www.technopat.net/feed/',
        'https://webrazzi.com/feed',
        'https://www.trthaber.com/bilim_teknoloji_articles.rss',
        'https://www.haberturk.com/rss/teknoloji.xml',
        'https://www.ntv.com.tr/teknoloji.rss'
      ]
    },
    {
      id: 'dunya', label: 'Dünya', theme: 'dunya',
      feeds: [
        'https://feeds.bbci.co.uk/turkce/rss.xml',
        'https://tr.euronews.com/rss',
        'https://www.trthaber.com/dunya_articles.rss',
        'https://www.haberturk.com/rss/kategori/dunya.xml',
        'https://www.ntv.com.tr/dunya.rss',
        'https://www.hurriyet.com.tr/rss/dunya',
        'https://www.sozcu.com.tr/feeds-rss-category-dunya'
      ]
    },
    {
      id: 'saglik', label: 'Sağlık', theme: 'saglik',
      feeds: [
        'https://www.trthaber.com/saglik_articles.rss',
        'https://www.haberturk.com/rss/saglik.xml',
        'https://www.ntv.com.tr/saglik.rss',
        'https://www.cnnturk.com/feed/rss/saglik/news',
        'https://www.sabah.com.tr/rss/saglik.xml',
        'https://www.sozcu.com.tr/feeds-rss-category-saglik'
      ]
    },
    {
      id: 'kultur', label: 'Kültür', theme: 'kultur',
      feeds: [
        'https://www.trthaber.com/kultur_sanat_articles.rss',
        'https://www.haberturk.com/rss/kategori/kultur-sanat.xml',
        'https://www.beyazperde.com/rss/haberler.xml',
        'https://www.cnnturk.com/feed/rss/kultur-sanat/news',
        'https://www.sabah.com.tr/rss/kultur-sanat.xml',
        'https://www.sozcu.com.tr/feeds-rss-category-kultur-sanat'
      ]
    },
    {
      id: 'yasam', label: 'Yaşam', theme: 'yasam',
      feeds: [
        'https://www.trthaber.com/yasam_articles.rss',
        'https://www.haberturk.com/rss/kategori/yasam.xml',
        'https://www.ntv.com.tr/yasam.rss',
        'https://www.hurriyet.com.tr/rss/yasam',
        'https://www.cnnturk.com/feed/rss/yasam/news',
        'https://www.sozcu.com.tr/feeds-rss-category-yasam'
      ]
    },
    {
      id: 'magazin', label: 'Magazin', theme: 'magazin',
      feeds: [
        'https://www.haberturk.com/rss/magazin.xml',
        'https://www.hurriyet.com.tr/rss/magazin',
        'https://www.cnnturk.com/feed/rss/magazin/news',
        'https://www.sabah.com.tr/rss/magazin.xml',
        'https://www.sozcu.com.tr/feeds-rss-category-magazin'
      ]
    },
    {
      id: 'bilim', label: 'Bilim', theme: 'bilim',
      feeds: [
        'https://evrimagaci.org/rss.xml',
        'https://www.trthaber.com/bilim_teknoloji_articles.rss',
        'https://feeds.bbci.co.uk/turkce/rss.xml',
        'https://www.technopat.net/feed/',
        'https://www.webtekno.com/rss.xml'
      ]
    }
  ];

  const CACHE_KEY = 'flow_news_cache_v30';
  const CACHE_TIME_KEY = 'flow_news_cache_time_v30';

  let selectedCategories = JSON.parse(localStorage.getItem('flow_categories')) || [];
  let allNews = [];
  let savedArticles = JSON.parse(localStorage.getItem('flow_saved') || '[]');
  let currentReaderUrl = '';
  let currentReaderTitle = '';
  let currentReaderSource = '';
  let currentReaderMode = 'reader';
  let currentReaderFallback = '';
  let allHomeItems = [];
  let activeHomeCategory = 'all';

  // DOM Elements
  const onboardingEl = document.getElementById('onboarding');
  const catGrid = document.getElementById('category-grid');
  const startBtn = document.getElementById('start-btn');
  const feedScreen = document.getElementById('feed-screen');
  const topHeader = document.getElementById('top-header');
  const feedContainer = document.getElementById('feed-container');
  const settingsScreen = document.getElementById('settings-screen');
  const settingsCatGrid = document.getElementById('settings-category-grid');
  const navBtns = document.querySelectorAll('.nav-btn');
  
  const readerOverlay = document.getElementById('article-reader');
  const readerContainer = document.getElementById('reader-container');
  const readerSource = document.getElementById('reader-source');
  const closeReaderBtn = document.getElementById('close-reader');
  const toggleReaderModeBtn = document.getElementById('toggle-reader-mode');
  const shareReaderBtn = document.getElementById('share-reader');

  if (closeReaderBtn) {
    closeReaderBtn.addEventListener('click', closeReader);
  }

  if (toggleReaderModeBtn) {
    toggleReaderModeBtn.addEventListener('click', () => {
      if (!currentReaderUrl) return;
      const nextMode = currentReaderMode === 'reader' ? 'web' : 'reader';
      openReader(currentReaderUrl, currentReaderSource, currentReaderTitle, nextMode, currentReaderFallback, false);
    });
  }
  
  if (shareReaderBtn) {
    shareReaderBtn.addEventListener('click', () => {
      if (navigator.share && currentReaderUrl) {
        navigator.share({
          title: currentReaderTitle || 'Flow',
          url: currentReaderUrl
        }).catch(console.error);
      }
    });
  }

  if (readerOverlay) {
    let rStartY = 0;
    let rCurrentY = 0;
    let rIsDragging = false;

    readerOverlay.addEventListener('touchstart', (e) => {
      if (currentReaderMode === 'web') return;
      const scrollEl = readerContainer?.firstElementChild;
      const scrollTop = scrollEl ? scrollEl.scrollTop : readerContainer.scrollTop;
      if (scrollTop > 2) return;
      rStartY = e.touches[0].clientY;
      rCurrentY = 0;
      rIsDragging = true;
      readerOverlay.style.transition = 'none';
    }, { passive: true });

    readerOverlay.addEventListener('touchmove', (e) => {
      if (!rIsDragging) return;
      rCurrentY = e.touches[0].clientY - rStartY;
      if (rCurrentY > 0) {
        readerOverlay.style.transform = `translateY(${rCurrentY}px)`;
      }
    }, { passive: true });

    readerOverlay.addEventListener('touchend', () => {
      if (!rIsDragging) return;
      rIsDragging = false;
      readerOverlay.style.transition = 'transform 0.3s cubic-bezier(0.25,1,0.5,1)';
      if (rCurrentY > 120) {
        closeReader();
      } else {
        readerOverlay.style.transform = '';
      }
      rCurrentY = 0;
    });
  }

  function closeReader() {
    if (!readerOverlay) return;
    readerOverlay.style.transform = '';
    readerOverlay.classList.remove('translate-y-0');
    readerOverlay.classList.add('translate-y-full');
    setTimeout(() => {
      readerOverlay.classList.add('hidden');
      if (readerContainer) {
        readerContainer.innerHTML = '';
        readerContainer.scrollTop = 0;
      }
    }, 300);
  }

  
  // Removed dead article-view DOM references
  
  // --- Initialization ---
  function init() {
    if (selectedCategories.length === 0) {
      showOnboarding();
    } else {
      showApp();
      loadNews();
    }
    renderSettingsCategories();
  }

  function toggleSave(item, btnEl) {
    const exists = savedArticles.findIndex(s => s.link === item.link);
    
    if (exists >= 0) {
      // Remove
      savedArticles.splice(exists, 1);
      if (btnEl) {
        btnEl.querySelector('i').className = 'ph ph-bookmark-simple text-lg';
        btnEl.classList.remove('border-white');
        btnEl.classList.add('border-white/15');
      }
    } else {
      // Save
      savedArticles.push({
        title: item.title,
        link: item.link,
        thumbnail: item.thumbnail,
        source: item.source || item.feedSourceTitle || extractSource(item.title) || 'Haber',
        categoryLabel: item._categoryLabel,
        theme: item._categoryId,
        pubDate: item.pubDate,
        description: item.content || item.description,
        savedAt: Date.now()
      });
      if (btnEl) {
        btnEl.querySelector('i').className = 'ph-fill ph-bookmark text-lg';
        btnEl.classList.remove('border-white/15');
        btnEl.classList.add('border', 'border-white');
      }
      if (navigator.vibrate) navigator.vibrate(10);
    }
    
    localStorage.setItem('flow_saved', JSON.stringify(savedArticles));
    
    const savedScreen = document.getElementById('saved-screen');
    if (savedScreen && !savedScreen.classList.contains('hidden')) {
      renderSavedScreen();
    }
  }

  function updateExpandedBookmark(link) {
    // We can use this later if we add a bookmark button to the reader header
  }

  function renderSavedScreen() {
    const container = document.getElementById('saved-container');
    const emptyState = document.getElementById('saved-empty');
    
    if (savedArticles.length === 0) {
      container.innerHTML = '';
      emptyState.classList.remove('hidden');
      emptyState.classList.add('flex');
    } else {
      emptyState.classList.add('hidden');
      emptyState.classList.remove('flex');
      
      const sorted = [...savedArticles].sort((a, b) => b.savedAt - a.savedAt);
      
      container.innerHTML = sorted.map(item => {
        const d = new Date(item.pubDate || Date.now());
        const diffMs = Date.now() - d.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);
        let dateStr = diffMins < 60 ? `${Math.max(1, diffMins)}d` : diffHours < 24 ? `${diffHours}s` : `${diffDays}g`;

        const bgStyle = item.thumbnail ? `background-image: url('${item.thumbnail}'); background-size: cover; background-position: center;` : '';
        
        return `
          <div class="saved-item flex w-full h-[100px] bg-white/5 rounded-xl overflow-hidden border border-white/10 relative" data-link="${item.link}">
            <div class="w-[100px] h-full shrink-0 theme-${item.theme}" style="${bgStyle}">
               ${!item.thumbnail ? `<div class="w-full h-full opacity-50 bg-gradient-to-br theme-${item.theme}"></div>` : ''}
            </div>
            <div class="flex-1 p-3 flex flex-col justify-between overflow-hidden">
              <div class="flex justify-between items-start">
                <span class="text-[9px] uppercase tracking-wider text-white/70">${item.categoryLabel}</span>
                <button class="unsave-btn p-1 -mr-1 text-white z-10">
                  <i class="ph-fill ph-bookmark text-lg"></i>
                </button>
              </div>
              <h3 class="text-sm font-serif font-bold text-white line-clamp-2 leading-snug">${item.title}</h3>
              <div class="flex items-center justify-between mt-1">
                <span class="text-xs text-white/50 truncate">${item.source}</span>
                <span class="text-xs text-white/30 shrink-0 ml-2">${dateStr}</span>
              </div>
            </div>
          </div>
        `;
      }).join('');
      
      container.querySelectorAll('.saved-item').forEach((el, idx) => {
        const item = sorted[idx];
        el.addEventListener('click', () => {
          openReader(item.link, item.source, item.title);
        });
        const unsaveBtn = el.querySelector('.unsave-btn');
        unsaveBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const exists = savedArticles.findIndex(s => s.link === item.link);
          if (exists >= 0) {
            savedArticles.splice(exists, 1);
            localStorage.setItem('flow_saved', JSON.stringify(savedArticles));
            renderSavedScreen();
            
            // Sync with feed if it's rendered
            const feedCardBtn = document.querySelector(`.bookmark-btn[data-link="${item.link}"]`);
            if (feedCardBtn) {
              feedCardBtn.querySelector('i').className = 'ph ph-bookmark-simple text-lg';
              feedCardBtn.classList.remove('border-white');
              feedCardBtn.classList.add('border-white/15');
            }
          }
        });
      });
    }
  }

  // --- Onboarding ---
  function showOnboarding() {
    onboardingEl.classList.remove('hidden');
    document.getElementById('main-nav').style.display = 'none'; // nav'ı gizle
    setTimeout(() => {
      onboardingEl.classList.remove('translate-y-full');
    }, 50);
    renderCategoryGrid(catGrid, selectedCategories, updateStartButton);
  }

  function hideOnboarding() {
    onboardingEl.classList.add('translate-y-full');
    setTimeout(() => {
      onboardingEl.classList.add('hidden');
    }, 500);
  }

  function renderCategoryGrid(container, selectedArr, callback) {
    container.innerHTML = '';
    CATEGORIES.forEach(cat => {
      const isSelected = selectedArr.includes(cat.id);
      const btn = document.createElement('button');
      btn.className = `btn-primary text-sm transition-all duration-200 ${isSelected
        ? 'border-white/40 text-white'
        : 'opacity-50'}`;

      btn.style.cssText = isSelected
        ? 'background: linear-gradient(135deg, rgba(255,70,0,0.25) 0%, rgba(0,130,255,0.25) 100%); box-shadow: inset 6px 4px 12px -4px rgba(255,70,0,0.4), inset -6px -4px 12px -4px rgba(0,130,255,0.4), 0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15); border-color: rgba(255,255,255,0.2);'
        : '';
      btn.textContent = cat.label;
      btn.onclick = () => {
        if (selectedArr.includes(cat.id)) {
          selectedArr.splice(selectedArr.indexOf(cat.id), 1);
        } else {
          selectedArr.push(cat.id);
        }
        renderCategoryGrid(container, selectedArr, callback);
        if (callback) callback();
      };
      container.appendChild(btn);
    });
  }

  function updateStartButton() {
    if (selectedCategories.length >= 2) {
      startBtn.disabled = false;
      startBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    } else {
      startBtn.disabled = true;
      startBtn.classList.add('opacity-50', 'cursor-not-allowed');
    }
  }

  startBtn.addEventListener('click', () => {
    localStorage.setItem('flow_categories', JSON.stringify(selectedCategories));
    hideOnboarding();
    showApp();
    loadNews();
  });

  // --- Navigation ---
  navBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const target = btn.dataset.target;
      navBtns.forEach(b => {
        b.classList.remove('active', 'text-white');
        b.classList.add('text-white/40');
        const icon = b.querySelector('i');
        icon.classList.remove('ph-fill');
        icon.classList.add('ph');
      });
      btn.classList.add('active', 'text-white');
      btn.classList.remove('text-white/40');
      const targetIcon = btn.querySelector('i');
      targetIcon.classList.add('ph-fill');
      targetIcon.classList.remove('ph');

      // Screens
      feedScreen.classList.add('hidden');
      settingsScreen.classList.add('hidden');
      const savedScreen = document.getElementById('saved-screen');
      if (savedScreen) savedScreen.classList.add('hidden');

      if (target === 'feed-screen') feedScreen.classList.remove('hidden');
      if (target === 'settings-screen') settingsScreen.classList.remove('hidden');
      if (target === 'saved-screen' && savedScreen) {
        savedScreen.classList.remove('hidden');
        savedScreen.classList.add('flex');
        renderSavedScreen();
      }
    });
  });

  function showApp() {
    document.getElementById('main-nav').style.display = ''; // nav'ı göster
    const homeScreen = document.getElementById('home-screen');
    homeScreen.style.display = '';
    homeScreen.classList.remove('hidden');
    document.getElementById('feed-screen').classList.add('hidden');
    document.getElementById('feed-screen').style.display = '';
  }

  function decodeEntities(str) {
    if (!str) return '';
    const txt = document.createElement('textarea');
    txt.innerHTML = str;
    return txt.value;
  }

  function resolveSourceName(feedUrl, itemSourceText) {
    try {
      const host = new URL(feedUrl).hostname.replace(/^www\./, '');
      if (SOURCE_NAMES[host]) return SOURCE_NAMES[host];
      for (const [domain, label] of Object.entries(SOURCE_NAMES)) {
        if (host.endsWith(domain)) return label;
      }
      if (itemSourceText && itemSourceText.trim()) return itemSourceText.trim();
      return host;
    } catch {
      return itemSourceText || 'Haber';
    }
  }

  // --- Data Fetching ---
  async function fetchRSSFeed(feedUrl) {
    const proxyUrl = `/api/rss?url=${encodeURIComponent(feedUrl)}`;

    try {
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(12000) });
      if (!res.ok) return [];
      const xmlText = await res.text();
      if (!xmlText.includes('<rss') && !xmlText.includes('<feed') && !xmlText.includes('<?xml')) return [];
      return parseRSSXML(xmlText, feedUrl);
    } catch (e) {
      console.warn(`RSS fetch failed (${feedUrl}):`, e.message);
      return [];
    }
  }

  function parseRSSXML(xmlText, feedUrl) {
    try {
      const parser = new DOMParser();
      const xml = parser.parseFromString(xmlText, 'application/xml');
      const items = Array.from(xml.querySelectorAll('item, entry'));

      return items.map(item => {
        const rawTitle = item.querySelector('title')?.textContent?.trim() || '';
        const title = decodeEntities(rawTitle).replace(/\s+/g, ' ').trim();

        let link = '';
        const linkNodes = Array.from(item.querySelectorAll('link'));
        for (const ln of linkNodes) {
          const textHref = ln.textContent?.trim();
          const attrHref = ln.getAttribute('href')?.trim();
          const rel = ln.getAttribute('rel');
          if (rel === 'enclosure') continue;
          if (attrHref && /^https?:\/\//i.test(attrHref) && (!rel || rel === 'alternate')) {
            link = attrHref;
            break;
          }
          if (textHref && /^https?:\/\//i.test(textHref)) {
            link = textHref;
            break;
          }
        }
        if (!link) {
          const guidEl = item.querySelector('guid');
          const guidText = guidEl?.textContent?.trim() || '';
          if (guidText && /^https?:\/\//i.test(guidText) && guidEl?.getAttribute('isPermaLink') !== 'false') {
            link = guidText;
          }
        }
        if (!link) {
          const idText = item.querySelector('id')?.textContent?.trim() || '';
          if (idText && /^https?:\/\//i.test(idText)) {
            link = idText;
          }
        }
        link = decodeEntities(link).trim();

        const description = item.querySelector('description')?.textContent ||
          item.querySelector('summary')?.textContent ||
          item.querySelector('content')?.textContent ||
          '';
        const contentEncoded = item.getElementsByTagNameNS('*', 'encoded')[0]?.textContent ||
          item.querySelector('content')?.textContent || '';

        const pubDate = item.querySelector('pubDate')?.textContent ||
          item.querySelector('published')?.textContent ||
          item.querySelector('updated')?.textContent || '';
        const itemSourceText = item.querySelector('source')?.textContent || '';
        const source = resolveSourceName(feedUrl, itemSourceText);

        let thumbnail = null;

        const mediaNodes = [
          item.getElementsByTagName('media:content')[0],
          item.getElementsByTagNameNS('*', 'content')[0],
          item.querySelector('enclosure'),
          item.querySelector('link[rel="enclosure"]'),
          item.getElementsByTagName('media:thumbnail')[0],
          item.getElementsByTagNameNS('*', 'thumbnail')[0]
        ];

        for (const node of mediaNodes) {
          if (!node) continue;
          const url = node.getAttribute('url') || node.getAttribute('href');
          const mimeType = node.getAttribute('type') || '';
          const medium = node.getAttribute('medium') || '';
          const isImageAttr = mimeType.startsWith('image/') || medium === 'image' ||
            node.tagName.toLowerCase().includes('thumbnail') ||
            node.tagName.toLowerCase().includes('media:content');
          if (url && /^https?:\/\//i.test(url) && (isImageAttr || /\.(jpg|jpeg|png|webp|avif)/i.test(url))) {
            thumbnail = url;
            break;
          }
        }

        if (!thumbnail) {
          const imageTagText = item.querySelector('image')?.textContent?.trim() ||
            item.querySelector('image > url')?.textContent?.trim() || '';
          if (imageTagText && /^https?:\/\//i.test(imageTagText)) {
            thumbnail = imageTagText;
          }
        }

        if (!thumbnail) {
          const htmlSources = [description, contentEncoded];
          for (const src of htmlSources) {
            if (!src) continue;
            const decodedHtml = decodeEntities(src);
            const imgMatch = decodedHtml.match(/<img[^>]+(?:src|data-src)=["'](https?:\/\/[^"'\s>]+)["']/i);
            if (imgMatch) {
              thumbnail = imgMatch[1];
              break;
            }
          }
        }

        if (!thumbnail) {
          const rawXml = new XMLSerializer().serializeToString(item);
          const decoded = rawXml.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
          const imgMatch = decoded.match(/(?:url|href|src|data-src)=["'](https?:\/\/[^"'\s>]+\.(?:jpg|jpeg|png|webp)[^"'\s>]*)["']/i);
          if (imgMatch) thumbnail = imgMatch[1];
        }

        if (thumbnail?.includes('nar.com.tr') || thumbnail?.includes('sozcu.com.tr')) {
          thumbnail = thumbnail.replace(/[-_]\d{2,4}x\d{2,4}(?=\.\w+)/, '');
        }

        if (thumbnail?.includes('ichef.bbci.co.uk')) {
          thumbnail = thumbnail.replace(/\/\d+\//, '/1024/');
        }

        if (thumbnail) {
          thumbnail = decodeEntities(thumbnail).trim();
        }

        const cleanDesc = decodeEntities(
          description
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
        );

        let cleanTitle = title;
        if (source && cleanTitle.endsWith(` - ${source}`)) {
          cleanTitle = cleanTitle.slice(0, -(` - ${source}`.length)).trim();
        }

        return {
          title: cleanTitle,
          link,
          description: cleanDesc,
          content: decodeEntities(contentEncoded.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()),
          pubDate,
          thumbnail,
          source
        };
      }).filter(i => i.title && i.link);
    } catch (e) {
      console.error('XML parse error:', e);
      return [];
    }
  }

  async function fetchCategoryNews(cat) {
    const results = await Promise.all(
      cat.feeds.map(feedUrl => fetchRSSFeed(feedUrl))
    );

    const items = [];
    results.forEach(feedItems => {
      feedItems.forEach(item => {
        items.push({
          ...item,
          categoryId: cat.id,
          categoryLabel: cat.label,
          _categoryId: cat.id,
          _categoryLabel: cat.label,
          _theme: cat.id
        });
      });
    });

    return items;
  }

  function interleaveBySource(items) {
    if (!items || items.length === 0) return [];
    const bySource = new Map();
    items.forEach(item => {
      const key = item.source || 'Diğer';
      if (!bySource.has(key)) bySource.set(key, []);
      bySource.get(key).push(item);
    });

    const buckets = Array.from(bySource.values()).map(list =>
      list.sort((a, b) => (new Date(b.pubDate || 0).getTime() || 0) - (new Date(a.pubDate || 0).getTime() || 0))
    );

    buckets.sort((a, b) => {
      const tA = new Date(a[0]?.pubDate || 0).getTime() || 0;
      const tB = new Date(b[0]?.pubDate || 0).getTime() || 0;
      return tB - tA;
    });

    const mixed = [];
    let index = 0;
    let added = true;
    while (added) {
      added = false;
      for (const bucket of buckets) {
        if (index < bucket.length) {
          mixed.push(bucket[index]);
          added = true;
        }
      }
      index++;
    }
    return mixed;
  }

  async function enrichMissingThumbnails(items) {
    const missing = items.filter(item => !item.thumbnail && item.link).slice(0, 24);
    if (missing.length === 0) return;

    const concurrency = 4;
    let cursor = 0;
    let updatedAny = false;

    async function worker() {
      while (cursor < missing.length) {
        const item = missing[cursor++];
        try {
          const res = await fetch(`/api/meta?url=${encodeURIComponent(item.link)}`, {
            signal: AbortSignal.timeout(7000)
          });
          if (!res.ok) continue;
          const data = await res.json();
          if (data?.image) {
            item.thumbnail = data.image;
            updatedAny = true;

            document.querySelectorAll('.card-header-inner').forEach(el => {
              if (el.dataset.cardLink === item.link) {
                el.style.backgroundImage = `url('${data.image}')`;
                el.style.backgroundSize = 'cover';
                el.style.backgroundPosition = 'center top';
              }
            });

            document.querySelectorAll('.news-list-item').forEach(row => {
              if (row.dataset.homeLink === item.link) {
                const thumbWrap = row.querySelector('.home-thumb-wrap');
                const img = row.querySelector('.home-thumb-img');
                if (thumbWrap && img) {
                  img.src = data.image;
                  thumbWrap.classList.remove('hidden');
                }
              }
            });
          }
        } catch {
          // Non-fatal metadata enrichment failure
        }
      }
    }

    await Promise.all(Array.from({ length: concurrency }, () => worker()));

    if (updatedAny) {
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(allNews));
      } catch {
        // Ignore storage quota errors
      }
    }
  }

  function formatArticleBody(description) {
    if (!description) return '<p class="text-white/50 text-sm">İçerik yüklenemedi.</p>';
    const clean = description.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    if (clean.length < 30) return '<p class="text-white/50 text-sm">Özet bulunmuyor, tam metin için haberi açabilirsiniz.</p>';
    const sentences = clean.match(/[^.!?]+[.!?]+/g) || [clean];
    const paragraphs = [];
    for (let i = 0; i < sentences.length; i += 4) {
      const chunk = sentences.slice(i, i + 4).join(' ').trim();
      if (chunk.length > 20) paragraphs.push(chunk);
    }
    if (paragraphs.length === 0) return `<p class="text-white/80 leading-relaxed text-[15px]">${clean}</p>`;
    return paragraphs.map(p => `<p class="text-white/80 leading-relaxed mb-4 text-[15px]">${p}</p>`).join('');
  }

  async function loadNews(forceRefresh = false) {
    feedContainer.innerHTML = '';
    renderSkeletons(3);

    localStorage.removeItem('flow_news_cache_v29');
    localStorage.removeItem('flow_news_cache_time_v29');

    const THIRTY_MINS = 30 * 60 * 1000;
    const now = Date.now();
    const cachedTime = localStorage.getItem(CACHE_TIME_KEY);
    const cachedData = localStorage.getItem(CACHE_KEY);

    if (!forceRefresh && cachedData && cachedTime && (now - parseInt(cachedTime, 10)) < THIRTY_MINS) {
      allNews = JSON.parse(cachedData);
      allHomeItems = allNews;
      renderHomeCategoryFilter(CATEGORIES, activeHomeCategory);
      renderHomeList(
        activeHomeCategory === 'all' ? allNews : allNews.filter(i => i.categoryId === activeHomeCategory),
        true
      );
      renderFeed(allNews);
      enrichMissingThumbnails(allNews);
      return;
    }

    try {
      allNews = [];
      let merged = [];

      const fetchPromises = selectedCategories.map(catId => {
        const cat = CATEGORIES.find(c => c.id === catId);
        return cat ? fetchCategoryNews(cat) : Promise.resolve([]);
      });

      const results = await Promise.all(fetchPromises);
      results.forEach(arr => { merged = merged.concat(arr); });

      const uniqueNews = [];
      const seenKeys = new Set();
      merged.forEach(item => {
        const normTitle = (item.title || '').trim().toLowerCase();
        const normLink = (item.link || '').trim();
        if (normTitle && normLink && !seenKeys.has(normTitle) && !seenKeys.has(normLink)) {
          seenKeys.add(normTitle);
          seenKeys.add(normLink);
          uniqueNews.push(item);
        }
      });

      const cutoff = Date.now() - (72 * 60 * 60 * 1000);
      let filteredMerged = [];

      const catGroups = {};
      uniqueNews.forEach(item => {
        const cId = item.categoryId;
        if (!catGroups[cId]) catGroups[cId] = [];
        catGroups[cId].push(item);
      });

      Object.values(catGroups).forEach(items => {
        const freshItems = items.filter(item => {
          const itemTime = new Date(item.pubDate || 0).getTime();
          return !Number.isNaN(itemTime) && itemTime > cutoff;
        });
        const chosen = freshItems.length > 0 ? freshItems : items;
        filteredMerged = filteredMerged.concat(interleaveBySource(chosen));
      });

      allNews = interleaveBySource(filteredMerged);

      if (allNews.length === 0) {
        throw new Error('No news found');
      }

      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(allNews.slice(0, 240)));
        localStorage.setItem(CACHE_TIME_KEY, now.toString());
      } catch {
        // Ignore storage quota overflow
      }

      renderFeed(allNews);

      allHomeItems = allNews;
      renderHomeCategoryFilter(CATEGORIES, activeHomeCategory);
      renderHomeList(
        activeHomeCategory === 'all' ? allNews : allNews.filter(i => i.categoryId === activeHomeCategory),
        true
      );
      enrichMissingThumbnails(allNews);
    } catch (err) {
      console.error('loadNews error:', err);
      renderErrorCard();
    }
  }

  function renderSkeletons(count) {
    feedContainer.innerHTML = '';
    for(let i=0; i<count; i++) {
      const section = document.createElement('div');
      section.className = 'snap-section';
      section.innerHTML = `
        <div class="news-card skeleton-card">
          <div class="card-overlay"></div>
        </div>
      `;
      feedContainer.appendChild(section);
    }
  }

  function renderErrorCard() {
    feedContainer.innerHTML = '';
    const section = document.createElement('div');
    section.className = 'snap-section';
    section.innerHTML = `
      <div class="news-card error-card">
        <i class="ph ph-warning-circle text-4xl text-white/50 mb-4"></i>
        <h3 class="text-xl font-serif text-white mb-2">Haberler Yüklenemedi</h3>
        <p class="text-white/50 text-sm mb-6">Lütfen bağlantınızı kontrol edip tekrar deneyin.</p>
        <button id="retry-btn" class="px-6 py-2 bg-white/10 rounded-full text-white/90 hover:bg-white/20 transition-colors">
          Tekrar Dene
        </button>
      </div>
    `;
    feedContainer.appendChild(section);
    document.getElementById('retry-btn').addEventListener('click', () => loadNews(true));
  }

  let expandedCard = null;

  // --- Rendering Feed ---
  function renderFeed(newsArray) {
    feedContainer.innerHTML = '';
    
    newsArray.forEach((newsItem, index) => {
      let descRaw = newsItem.content || newsItem.description || '';
      // content varsa ve description'dan uzunsa content'i kullan
      const bodyContent = (newsItem.content && newsItem.content.length > (newsItem.description || '').length) 
        ? newsItem.content 
        : (newsItem.description || newsItem.content || '');
      
      const imageUrl = newsItem.thumbnail;
      
      let cleanDesc = descRaw.replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim();
      let sentences = cleanDesc.split('. ').filter(s => s.trim().length > 0).map(s => s.trim());
      
      const paragraphsHtml = formatArticleBody(bodyContent);

      let teaser = sentences.slice(0, 2).join('. ') + (sentences.length > 2 ? '...' : (sentences.length > 0 ? '.' : ''));
      
      const titleText = newsItem.title || '';
      let sourceName = newsItem.source || newsItem.feedSourceTitle || extractSource(titleText) || 'Haber';
      const cleanTitle = titleText;
      const authorText = newsItem.author ? `Yazar: ${newsItem.author}` : '';
      
      const section = document.createElement('div');
      section.className = 'snap-section';
      
      const card = document.createElement('div');
      card.className = `news-card theme-${newsItem._theme}`;
      
      const bgStyle = imageUrl ? `background-image: url('${imageUrl}'); background-size: cover; background-position: center top;` : '';

      const d = new Date(newsItem.pubDate || Date.now());
      const diffMs = Date.now() - d.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);
      
      let dateStr = '';
      if (diffMins < 60) dateStr = `${Math.max(1, diffMins)} dakika önce`;
      else if (diffHours < 24) dateStr = `${diffHours} saat önce`;
      else dateStr = `${diffDays} gün önce`;

      const isSaved = savedArticles.some(s => s.link === newsItem.link);

      card.dataset.articleUrl = newsItem.link || '';
      card.dataset.authorText = authorText;

      card.innerHTML = `
        <div class="card-header-inner theme-${newsItem._theme}" data-card-link="${newsItem.link}" style="${bgStyle}">
          <div class="card-overlay"></div>
          
          <div class="absolute top-6 left-6 z-10 flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/30 backdrop-blur-sm border border-white/10">
            <div class="w-2 h-2 rounded-full theme-${newsItem._theme}-dot"></div>
            <span class="text-[10px] uppercase tracking-[0.2em] text-white/90 font-bold">${newsItem._categoryLabel}</span>
          </div>
          
          <div class="absolute top-6 right-6 z-10 feed-only flex items-center gap-2">
            <span class="text-xs text-white/80 font-medium [text-shadow:0_1px_6px_rgba(0,0,0,0.75)]">${sourceName}</span>
          </div>

          <!-- Bookmark Button -->
          <button class="bookmark-btn feed-only absolute top-[52px] right-6 w-9 h-9 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center z-20 text-white ${isSaved ? 'border border-white' : 'border border-white/15'}" data-link="${newsItem.link}">
            <i class="${isSaved ? 'ph-fill ph-bookmark' : 'ph ph-bookmark-simple'} text-lg"></i>
          </button>

          <button class="close-article absolute top-6 right-6 w-10 h-10 rounded-full bg-white/20 backdrop-blur flex items-center justify-center z-50 text-white shadow-lg">
            <i class="ph ph-x text-xl"></i>
          </button>
          
          <div class="card-content z-10 flex-col">
            <div class="flex justify-between items-center mb-1 w-full expanded-only absolute top-[-30px] px-6 left-0">
              <span class="text-xs text-white/40">${sourceName}</span>
            </div>
            
            <p class="text-[10px] tracking-widest text-white/70 mb-1 uppercase feed-only">${newsItem._categoryLabel}</p>
            <h2 class="text-[22px] font-serif italic font-bold leading-[1.25] mb-2">${cleanTitle}</h2>
            
            <p class="text-[13px] font-light text-white/70 line-clamp-2 feed-only">${teaser}</p>
            <p class="text-xs text-white/40 mt-1 expanded-only">${dateStr}</p>
          </div>
        </div>
        
        <div class="card-body">
          <div class="expanded-article-body text-white/85 leading-relaxed text-[16px] font-light space-y-4">
            ${authorText ? `<p class="text-xs text-white/40 mb-4 uppercase tracking-widest">${authorText}</p>` : ''}
            ${paragraphsHtml}
          </div>
          <div class="expanded-loading hidden flex items-center gap-2.5 text-xs text-white/45 mt-5">
            <div class="w-4 h-4 border-2 border-white/20 border-t-white/75 rounded-full animate-spin"></div>
            <span>Haberin tamamı yükleniyor...</span>
          </div>
          <button class="open-inapp-page-btn btn-primary btn-white mt-8 w-full">
            Haberin Tamamı <i class="ph ph-browsers"></i>
          </button>
        </div>
      `;

      const closeBtn = card.querySelector('.close-article');
      const inAppPageBtn = card.querySelector('.open-inapp-page-btn');
      const bookmarkBtn = card.querySelector('.bookmark-btn');
      
      inAppPageBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openReader(newsItem.link, sourceName, cleanTitle, 'web', bodyContent);
      });

      bookmarkBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleSave(newsItem, bookmarkBtn);
      });
      
      card.addEventListener('click', (e) => {
        if (!card.classList.contains('card-expanded') && !e.target.closest('.close-article')) {
          expandCard(card);
        }
      });
      
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeCard(card);
      });

      let startY = 0;
      let currentY = 0;
      let isDragging = false;
      let startTime = 0;

      card.addEventListener('touchstart', (e) => {
        if (card.classList.contains('card-expanded') && card.scrollTop <= 1) { 
          startY = e.touches[0].clientY;
          isDragging = true;
          startTime = Date.now();
          card.style.transition = 'none';
        }
      });

      card.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        const y = e.touches[0].clientY;
        currentY = y - startY;

        if (currentY > 0) {
          const scale = Math.max(0.85, 1 - (currentY / window.innerHeight) * 0.3);
          card.style.transform = `translateY(${currentY}px) scale(${scale})`;
          card.style.borderRadius = `${Math.min(32, (currentY / 120) * 32)}px`;
        } else {
          isDragging = false;
          card.style.transform = '';
          card.style.borderRadius = '';
          card.style.transition = '';
        }
      });

      card.addEventListener('touchend', (e) => {
        if (!isDragging) return;
        isDragging = false;
        
        const timeDelta = Date.now() - startTime;
        const velocity = currentY / timeDelta; 

        if (currentY > 120 || velocity > 0.5) {
          card.style.transition = 'transform 0.4s cubic-bezier(0.25, 1, 0.5, 1), border-radius 0.4s cubic-bezier(0.25, 1, 0.5, 1)';
          card.style.transform = ''; 
          card.style.borderRadius = '';
          closeCard(card);
        } else {
          card.style.transition = 'transform 0.4s cubic-bezier(0.25, 1, 0.5, 1), border-radius 0.4s cubic-bezier(0.25, 1, 0.5, 1)';
          card.style.transform = '';
          card.style.borderRadius = '0';
          setTimeout(() => {
            card.style.transition = ''; 
            card.style.borderRadius = ''; 
          }, 400);
        }
        currentY = 0;
      });

      section.appendChild(card);
      feedContainer.appendChild(section);
    });
  }

  function extractSource(title) {
    if (!title) return '';
    const parts = title.split(' - ');
    return parts.length > 1 ? parts[parts.length - 1] : '';
  }

  // --- In-App Reader & Web View ---
  window.openReader = async function(url, sourceName, title, initialMode = 'reader', fallbackDesc = '') {
    return openReader(url, sourceName, title, initialMode, fallbackDesc);
  };

  function updateReaderToggleIcon(mode) {
    if (!toggleReaderModeBtn) return;
    const icon = toggleReaderModeBtn.querySelector('i');
    if (mode === 'web') {
      toggleReaderModeBtn.title = 'Okuyucu Modu';
      if (icon) icon.className = 'ph ph-article text-xl';
    } else {
      toggleReaderModeBtn.title = 'Web Görünümü';
      if (icon) icon.className = 'ph ph-globe text-xl';
    }
  }

  function renderInAppWebView(url) {
    currentReaderMode = 'web';
    updateReaderToggleIcon('web');
    readerContainer.className = 'flex-1 w-full overflow-hidden relative bg-[#0F0E17]';
    readerContainer.innerHTML = `
      <div class="relative w-full h-full bg-[#0F0E17]">
        <div id="webview-loading" class="absolute inset-0 flex items-center justify-center text-white/40 pointer-events-none">
          <div class="text-center">
            <div class="w-8 h-8 border-2 border-white/20 border-t-white/80 rounded-full animate-spin mx-auto mb-3"></div>
            <p class="text-sm">Sayfa uygulama içinde açılıyor...</p>
          </div>
        </div>
        <iframe
          src="/api/page?url=${encodeURIComponent(url)}"
          class="w-full h-full border-0 relative z-10 bg-white"
          sandbox="allow-scripts allow-forms"
          referrerpolicy="no-referrer"
          onload="document.getElementById('webview-loading')?.remove()"
        ></iframe>
      </div>
    `;
  }

  async function openReader(url, sourceName, title, initialMode = 'reader', fallbackDesc = '', autoWebFallback = true) {
    currentReaderUrl = url;
    currentReaderTitle = title;
    currentReaderSource = sourceName;
    currentReaderFallback = fallbackDesc;
    currentReaderMode = initialMode;

    readerSource.textContent = sourceName || 'HABER';
    readerOverlay.classList.remove('hidden');
    updateReaderToggleIcon(initialMode);

    requestAnimationFrame(() => {
      readerOverlay.classList.remove('translate-y-full');
      readerOverlay.classList.add('translate-y-0');
    });

    if (initialMode === 'web') {
      renderInAppWebView(url);
      return;
    }

    readerContainer.className = 'flex-1 w-full overflow-y-auto relative bg-[#0F0E17]';
    readerContainer.innerHTML = `
      <div class="flex items-center justify-center h-full text-white/40">
        <div class="text-center">
          <div class="w-8 h-8 border-2 border-white/20 border-t-white/80 rounded-full animate-spin mx-auto mb-3"></div>
          <p class="text-sm">Haber yükleniyor...</p>
        </div>
      </div>
    `;

    try {
      const res = await fetch(`/api/article?url=${encodeURIComponent(url)}`, {
        signal: AbortSignal.timeout(15000)
      });
      if (!res.ok) throw new Error('HTTP error');
      const data = await res.json();

      if (data.error || !data.content) throw new Error('İçerik alınamadı');

      readerContainer.innerHTML = `
        <div class="p-6 pb-20 overflow-y-auto h-full text-white bg-[#0F0E17]">
          ${data.image ? `<img src="${data.image}" alt="" class="w-full h-52 object-cover rounded-2xl mb-5 bg-white/5" onerror="this.style.display='none'">` : ''}
          <h1 class="text-2xl font-serif italic font-bold leading-snug mb-6">${data.title || title}</h1>
          <div class="prose text-white/80 text-[16px] leading-relaxed space-y-4">
            ${data.content}
          </div>
          <button id="reader-open-web-btn" class="btn-primary w-full mt-10 mb-4">
            Haberin Tamamı <i class="ph ph-globe"></i>
          </button>
        </div>
      `;

      document.getElementById('reader-open-web-btn')?.addEventListener('click', () => {
        renderInAppWebView(url);
      });
    } catch {
      if (autoWebFallback) {
        renderInAppWebView(url);
        return;
      }
      readerContainer.innerHTML = `
        <div class="p-6 pb-20 overflow-y-auto h-full text-white bg-[#0F0E17]">
          <h1 class="text-2xl font-serif italic font-bold leading-snug mb-6">${title || ''}</h1>
          <div class="prose text-white/80 text-[16px] leading-relaxed space-y-4">
            ${fallbackDesc ? formatArticleBody(fallbackDesc) : '<p class="text-white/50 text-sm">Okuyucu görünümü bu kaynak için alınamadı.</p>'}
          </div>
          <button id="reader-open-web-btn" class="btn-primary btn-white w-full mt-10 mb-4">
            Haberin Tamamı <i class="ph ph-globe"></i>
          </button>
        </div>
      `;
      document.getElementById('reader-open-web-btn')?.addEventListener('click', () => {
        renderInAppWebView(url);
      });
    }
  }

  async function loadFullArticleIntoCard(card) {
    const articleUrl = card.dataset.articleUrl;
    if (!articleUrl || card.dataset.fullLoaded === 'true' || card.dataset.fullLoading === 'true') {
      return;
    }

    const bodyEl = card.querySelector('.expanded-article-body');
    const loadingEl = card.querySelector('.expanded-loading');
    const headerInner = card.querySelector('.card-header-inner');
    const authorText = card.dataset.authorText || '';

    card.dataset.fullLoading = 'true';
    if (loadingEl) loadingEl.classList.remove('hidden');

    try {
      const res = await fetch(`/api/article?url=${encodeURIComponent(articleUrl)}`, {
        signal: AbortSignal.timeout(12000)
      });
      if (!res.ok) throw new Error('Article fetch failed');
      const data = await res.json();

      if (data?.image && headerInner && !headerInner.style.backgroundImage) {
        headerInner.style.backgroundImage = `url('${data.image}')`;
        headerInner.style.backgroundSize = 'cover';
        headerInner.style.backgroundPosition = 'center top';
      }

      if (data?.content && bodyEl) {
        const prefix = authorText
          ? `<p class="text-xs text-white/40 mb-4 uppercase tracking-widest">${authorText}</p>`
          : '';
        bodyEl.innerHTML = `${prefix}${data.content}`;
        card.dataset.fullLoaded = 'true';
      }
    } catch {
      // Keep RSS summary if full article extraction is blocked by upstream
    } finally {
      delete card.dataset.fullLoading;
      if (loadingEl) loadingEl.classList.add('hidden');
    }
  }

  // --- FLIP Animation ---
  function expandCard(card) {
    if (expandedCard) return;
    expandedCard = card;

    if (navigator.vibrate) navigator.vibrate(10);
    
    if (topHeader) topHeader.style.opacity = '0';
    
    // 1. Get position
    const rect = card.getBoundingClientRect();
    
    // Lock body/feed scroll
    feedContainer.style.overflow = 'hidden';
    
    // 2. Set inline fixed position to current rect
    card.style.position = 'fixed';
    card.style.top = `${rect.top}px`;
    card.style.left = `${rect.left}px`;
    card.style.width = `${rect.width}px`;
    card.style.height = `${rect.height}px`;
    card.style.margin = '0';
    card.style.zIndex = '50';
    
    // 3. Force reflow
    card.offsetHeight;
    
    // 4. Add expanded class and push history state
    requestAnimationFrame(() => {
      card.classList.add('card-expanded');
      history.pushState({ cardExpanded: true }, '');
    });

    loadFullArticleIntoCard(card);
  }

  function closeCard(card, isPopState = false) {
    if (!expandedCard || expandedCard !== card) return;
    
    card.scrollTo({ top: 0, behavior: 'auto' }); 
    card.classList.remove('card-expanded');
    
    if (topHeader) topHeader.style.opacity = '1';
    
    setTimeout(() => {
      card.style.position = '';
      card.style.top = '';
      card.style.left = '';
      card.style.width = '';
      card.style.height = '';
      card.style.margin = '';
      card.style.zIndex = '';
      
      feedContainer.style.overflow = '';
      expandedCard = null;
      
      // If closed manually via X button, we should pop the state we pushed
      if (!isPopState) {
        history.back();
      }
    }, 500); // match CSS transition duration
  }

  // Handle back button for expanded card
  window.addEventListener('popstate', (e) => {
    if (expandedCard) {
      closeCard(expandedCard, true);
    }
  });

  // --- Settings ---
  function renderSettingsCategories() {
    renderCategoryGrid(settingsCatGrid, selectedCategories, () => {
      localStorage.setItem('flow_categories', JSON.stringify(selectedCategories));
      loadNews(true); // reload news with new categories
    });
  }

let homeListPage = 0;
const HOME_PAGE_SIZE = 20;
let _homeItems = [];

function renderHomeList(items, reset = true) {
  const list = document.getElementById('home-news-list');
  if (!list) return;

  if (reset) {
    homeListPage = 0;
    _homeItems = items;
    list.innerHTML = '';
  }

  const start = homeListPage * HOME_PAGE_SIZE;
  const end = start + HOME_PAGE_SIZE;
  const pageItems = _homeItems.slice(start, end);
  const hasMore = end < _homeItems.length;

  const existingBtn = list.querySelector('.load-more-btn');
  if (existingBtn) existingBtn.remove();

  pageItems.forEach((item) => {
    const div = document.createElement('div');
    div.className = 'news-list-item flex gap-3 py-4 border-b border-white/8 cursor-pointer';
    div.dataset.homeLink = item.link || '';
    div.innerHTML = `
      <div class="flex-1 min-w-0 flex flex-col justify-between gap-2">
        <h3 class="text-[15px] font-semibold leading-[1.35] text-white line-clamp-3">${item.title}</h3>
        <div class="flex items-center gap-1.5 mt-1">
          <span class="text-[11px] font-bold tracking-wide uppercase text-white/50">${item.source || ''}</span>
          <span class="text-white/20 text-[10px]">•</span>
          <span class="text-[11px] text-white/30">${formatTimeAgo(item.pubDate)}</span>
        </div>
      </div>
      <div class="home-thumb-wrap w-[90px] h-[70px] rounded-xl overflow-hidden flex-shrink-0 bg-white/5 ${item.thumbnail ? '' : 'hidden'}">
        <img src="${item.thumbnail || ''}" alt="" class="home-thumb-img w-full h-full object-cover" loading="lazy" onerror="this.parentElement.classList.add('hidden')">
      </div>
    `;
    div.addEventListener('click', () => {
      openReader(item.link, item.source || '', item.title || '', 'reader', item.content || item.description || '');
    });
    list.appendChild(div);
  });

  if (hasMore) {
    const btn = document.createElement('button');
    btn.className = 'load-more-btn btn-primary w-full mt-2 mb-6';
    btn.textContent = 'Daha fazla göster';
    btn.addEventListener('click', () => {
      homeListPage++;
      renderHomeList(_homeItems, false);
    });
    list.appendChild(btn);
  }
}

  function renderHomeCategoryFilter(categories, activeId) {
    const filter = document.getElementById('home-category-filter');
    if (!filter) return;
    const visibleCats = categories.filter(c => selectedCategories.includes(c.id));
    
    const makeStyle = (isActive) => isActive
      ? 'background: linear-gradient(135deg, rgba(255,70,0,0.25) 0%, rgba(0,130,255,0.25) 100%); box-shadow: inset 6px 4px 12px -4px rgba(255,70,0,0.4), inset -6px -4px 12px -4px rgba(0,130,255,0.4), 0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15); border-color: rgba(255,255,255,0.2); color: white;'
      : 'opacity: 0.5;';

    filter.innerHTML = `
      <button onclick="filterHomeByCategory('all')" 
        class="btn-primary text-sm flex-shrink-0"
        style="${makeStyle(activeId === 'all')}">
        Tümü
      </button>
      ${visibleCats.map(cat => `
        <button onclick="filterHomeByCategory('${cat.id}')"
          class="btn-primary text-sm flex-shrink-0"
          style="${makeStyle(activeId === cat.id)}">
          ${cat.label}
        </button>
      `).join('')}
    `;
  }

window.filterHomeByCategory = function(categoryId) {
  activeHomeCategory = categoryId;
  renderHomeCategoryFilter(CATEGORIES, categoryId);
  const filtered = categoryId === 'all'
    ? allHomeItems
    : allHomeItems.filter(i => i.categoryId === categoryId);
  renderHomeList(filtered, true);
};

function switchTab(activeId) {
  const indicator = document.getElementById('nav-indicator');
  const allItems = document.querySelectorAll('.nav-item');
  const currentActive = document.querySelector('.nav-item.active');
  const currentIndex = currentActive ? parseInt(currentActive.dataset.index) : 0;
  const newIndex = parseInt(document.getElementById(activeId).dataset.index);
  
  allItems.forEach(i => i.classList.remove('active'));
  document.getElementById(activeId).classList.add('active');
  
  const targetEl = document.getElementById(activeId);
  const isRight = newIndex > currentIndex;
  indicator.style.left = targetEl.offsetLeft + 'px';
  if (isRight) indicator.classList.add('stretch-right');
  else if (newIndex < currentIndex) indicator.classList.add('stretch-left');
  setTimeout(() => indicator.classList.remove('stretch-right','stretch-left'), 250);
}

  document.getElementById('tab-home')?.addEventListener('click', () => {
    switchTab('tab-home');
    ['feed-screen','settings-screen'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.style.display = 'none'; el.classList.add('hidden'); }
    });
    const savedScreen = document.getElementById('saved-screen');
    if (savedScreen) { savedScreen.style.display = 'none'; savedScreen.classList.add('hidden'); }
    document.getElementById('home-screen').style.display = '';
    document.getElementById('home-screen').classList.remove('hidden');
  });

  document.getElementById('tab-reels')?.addEventListener('click', () => {
    switchTab('tab-reels');
    ['home-screen','settings-screen'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.style.display = 'none'; el.classList.add('hidden'); }
    });
    const savedScreen = document.getElementById('saved-screen');
    if (savedScreen) { savedScreen.style.display = 'none'; savedScreen.classList.add('hidden'); }
    document.getElementById('feed-screen').style.display = '';
    document.getElementById('feed-screen').classList.remove('hidden');
  });

  document.getElementById('tab-saved')?.addEventListener('click', () => {
    switchTab('tab-saved');
    ['home-screen','feed-screen','settings-screen'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.style.display = 'none'; el.classList.add('hidden'); }
    });
    const savedScreen = document.getElementById('saved-screen');
    if (savedScreen) {
      savedScreen.style.display = 'flex';
      savedScreen.classList.remove('hidden');
      renderSavedScreen();
    }
  });

  document.getElementById('tab-settings')?.addEventListener('click', () => {
    switchTab('tab-settings');
    ['home-screen','feed-screen'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.style.display = 'none'; el.classList.add('hidden'); }
    });
    const savedScreen = document.getElementById('saved-screen');
    if (savedScreen) { savedScreen.style.display = 'none'; savedScreen.classList.add('hidden'); }
    const settingsScreen = document.getElementById('settings-screen');
    if (settingsScreen) {
      settingsScreen.style.display = 'flex';
      settingsScreen.classList.remove('hidden');
    }
  });

  function formatTimeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return mins + 'dk';
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours + 's';
    return Math.floor(hours / 24) + 'g';
  }

  // Init
  init();
});
