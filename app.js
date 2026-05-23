document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initReleaseDownloader();
  initGallery();
  initCompatibility();
});

/* Mobile Navbar Toggle */
function initNavbar() {
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.querySelector('.nav-links');
  const navbar = document.querySelector('.navbar');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
      navToggle.classList.toggle('active');
    });

    // Close menu when clicking links
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('active');
        navToggle.classList.remove('active');
      });
    });
  }

  // Navbar scroll background change
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });
}

/* GitHub Latest Release Fetcher with Cache */
async function initReleaseDownloader() {
  const downloadBtn = document.getElementById('downloadBtn');
  const downloadSubtext = document.getElementById('downloadSubtext');
  
  const repo = 'xyzmean/ajazz-pro';
  const cacheKey = 'ajazz_pro_latest_release';
  const cacheTimeKey = 'ajazz_pro_latest_release_time';
  const cacheDuration = 5 * 60 * 1000; // 5 minutes

  const defaultUrl = `https://github.com/${repo}/releases/latest`;
  const defaultSubtext = 'Скачать .EXE установщик';

  function applyReleaseData(data) {
    if (!data || !data.tag_name) {
      downloadBtn.href = defaultUrl;
      downloadSubtext.textContent = defaultSubtext;
      return;
    }

    // Find first windows executable asset (.exe)
    let downloadUrl = defaultUrl;
    let sizeStr = '';
    
    if (data.assets && data.assets.length > 0) {
      const exeAsset = data.assets.find(asset => asset.name.endsWith('.exe'));
      if (exeAsset) {
        downloadUrl = exeAsset.browser_download_url;
        // Format size to MB
        const sizeMb = (exeAsset.size / (1024 * 1024)).toFixed(1);
        sizeStr = ` • ${sizeMb} MB`;
      }
    }

    downloadBtn.href = downloadUrl;
    downloadSubtext.textContent = `${data.tag_name}${sizeStr}`;
  }

  // Check Session Storage cache
  const cachedData = sessionStorage.getItem(cacheKey);
  const cachedTime = sessionStorage.getItem(cacheTimeKey);
  const now = Date.now();

  if (cachedData && cachedTime && (now - cachedTime < cacheDuration)) {
    try {
      applyReleaseData(JSON.parse(cachedData));
      return;
    } catch (e) {
      sessionStorage.removeItem(cacheKey);
    }
  }

  // Fetch from API
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`);
    if (!response.ok) throw new Error('API request failed');
    
    const data = await response.json();
    
    // Save to cache
    sessionStorage.setItem(cacheKey, JSON.stringify(data));
    sessionStorage.setItem(cacheTimeKey, now.toString());
    
    applyReleaseData(data);
  } catch (error) {
    console.warn('Failed to fetch latest release from GitHub API:', error);
    // Use fallback values
    downloadBtn.href = defaultUrl;
    downloadSubtext.textContent = 'Перейти к релизам';
  }
}

/* Gallery Slider Controller */
function initGallery() {
  const tabs = document.querySelectorAll('.gallery-tab');
  const slides = document.querySelectorAll('.gallery-slide');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-target');

      // Update tabs state
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      // Update slides state
      slides.forEach(slide => {
        slide.classList.remove('active');
        if (slide.id === `slide-${target}`) {
          slide.classList.add('active');
        }
      });
    });
  });
}

/* Device Compatibility Grid Generator & Filters */
async function initCompatibility() {
  const searchInput = document.getElementById('modelSearch');
  const chips = document.querySelectorAll('.chip');
  const modelsGrid = document.getElementById('modelsGrid');
  const modelsLoading = document.getElementById('modelsLoading');

  let deviceModels = [];
  let activeFilter = 'all';
  let searchQuery = '';

  const featureTranslations = {
    customKeys: { text: 'Клавиши', isCyan: true },
    lighting: { text: 'RGB Подсветка', isCyan: true },
    macro: { text: 'Макросы', isCyan: true },
    tft: { text: 'TFT Экран', isPurple: true },
    settings: { text: 'Настройки', isCyan: true },
    performance: { text: 'Магнитные оси', isPurple: true },
    advancedKeys: { text: 'RT Настройки', isPurple: true }
  };

  function renderModels() {
    modelsGrid.innerHTML = '';
    
    // Filter and search logic
    const filtered = deviceModels.filter(model => {
      // Filter category match
      let matchesFilter = true;
      if (activeFilter === '980') {
        matchesFilter = model.name.toUpperCase().includes('980');
      } else if (activeFilter === '820') {
        matchesFilter = model.name.toUpperCase().includes('820');
      } else if (activeFilter === '680') {
        matchesFilter = model.name.toUpperCase().includes('680');
      } else if (activeFilter === 'other') {
        const uppercaseName = model.name.toUpperCase();
        matchesFilter = !uppercaseName.includes('980') && !uppercaseName.includes('820') && !uppercaseName.includes('680');
      }

      // Search match
      let matchesSearch = true;
      if (searchQuery) {
        const query = searchQuery.toUpperCase();
        matchesSearch = 
          model.name.toUpperCase().includes(query) || 
          model.productId.toString().includes(query) ||
          model.vendorId.toString().includes(query);
      }

      return matchesFilter && matchesSearch;
    });

    if (filtered.length === 0) {
      modelsGrid.innerHTML = `
        <div class="no-results">
          Клавиатуры не найдены. Попробуйте изменить параметры поиска.
        </div>
      `;
      modelsGrid.style.gridTemplateColumns = '1fr';
      return;
    } else {
      modelsGrid.style.gridTemplateColumns = '';
    }

    filtered.forEach(model => {
      const card = document.createElement('div');
      card.className = 'model-card';

      // Feature badges HTML
      const badgesHTML = Object.keys(featureTranslations).map(featKey => {
        const isSupported = model.routesName && model.routesName.includes(featKey);
        const trans = featureTranslations[featKey];
        
        if (isSupported) {
          const badgeClass = trans.isPurple ? 'badge-feat active-purple' : 'badge-feat active-cyan';
          return `<span class="${badgeClass}">${trans.text}</span>`;
        } else {
          return `<span class="badge-feat disabled">${trans.text}</span>`;
        }
      }).join('');

      card.innerHTML = `
        <div>
          <div class="model-header">
            <h3 class="model-name">${model.name}</h3>
            <span class="model-badge-conn">${model.connectType || 'USB'}</span>
          </div>
          <div class="model-meta">
            <div class="model-meta-item">Vendor ID: <span>0x${model.vendorId.toString(16).toUpperCase()} (${model.vendorId})</span></div>
            <div class="model-meta-item">Product ID: <span>0x${model.productId.toString(16).toUpperCase()} (${model.productId})</span></div>
          </div>
        </div>
        
        <div class="model-divider"></div>
        
        <div class="model-features">
          <div class="model-features-title">Поддерживаемые функции</div>
          <div class="feature-badges-list">
            ${badgesHTML}
          </div>
        </div>
      `;

      modelsGrid.appendChild(card);
    });
  }

  // Fetch models.json local static file
  try {
    const response = await fetch('./models.json');
    if (!response.ok) throw new Error('Failed to fetch models configuration');
    
    deviceModels = await response.json();
    
    // Hide loading, show grid
    modelsLoading.classList.add('hidden');
    modelsGrid.classList.remove('hidden');
    
    renderModels();
  } catch (err) {
    console.error('Failed to load models database:', err);
    modelsLoading.innerHTML = `
      <div class="error-loading">
        ⚠️ Не удалось загрузить базу совместимости клавиатур.
      </div>
    `;
  }

  // Set search filter listeners
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      renderModels();
    });
  }

  // Set filter chips listeners
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      chips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeFilter = chip.getAttribute('data-filter');
      renderModels();
    });
  });
}
