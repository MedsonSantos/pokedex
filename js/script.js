const pokemonName = document.querySelector('.pokemon_name');
const pokemonNumber = document.querySelector('.pokemon_number');
const pokemonTypes = document.querySelector('.pokemon_types');
const pokemonMeta = document.querySelector('.pokemon_meta');
const pokemonImage = document.querySelector('.pokemon_image');

const form = document.querySelector('.form');
const input = document.querySelector('.input_search');
const btnPrev = document.querySelector('.btn-prev');
const btnNext = document.querySelector('.btn-next');
const btnCry = document.querySelector('.btn-cry');
const btnShiny = document.querySelector('.btn-shiny');
const btnStats = document.querySelector('.btn-stats');
const btnRandom = document.querySelector('.btn-random');

const statsOverlay = document.querySelector('#statsOverlay');
const btnCloseStats = document.querySelector('#btnCloseStats');
const statsList = document.querySelector('#statsList');

const MAX_POKEMON_ID = 1025;
let searchPokemon = 1;
let isShiny = false;
let currentPokemonData = null;
let currentCryUrl = '';
let cryAudio = new Audio();

const pokemonCache = new Map();
const abilityCache = new Map();

const TYPE_CONFIG = {
  normal: { label: 'Normal', slug: 'normal' },
  fighting: { label: 'Lutador', slug: 'fighting' },
  flying: { label: 'Voador', slug: 'flying' },
  poison: { label: 'Veneno', slug: 'poison' },
  ground: { label: 'Terra', slug: 'ground' },
  rock: { label: 'Pedra', slug: 'rock' },
  bug: { label: 'Inseto', slug: 'bug' },
  ghost: { label: 'Fantasma', slug: 'ghost' },
  steel: { label: 'Aço', slug: 'steel' },
  fire: { label: 'Fogo', slug: 'fire' },
  water: { label: 'Água', slug: 'water' },
  grass: { label: 'Folha', slug: 'grass' },
  electric: { label: 'Elétrico', slug: 'electric' },
  psychic: { label: 'Psíquico', slug: 'psychic' },
  ice: { label: 'Gelo', slug: 'ice' },
  dragon: { label: 'Dragão', slug: 'dragon' },
  dark: { label: 'Sombrio', slug: 'dark' },
  fairy: { label: 'Fada', slug: 'fairy' }
};

const STAT_LABELS = {
  hp: 'HP',
  attack: 'Ataque',
  defense: 'Defesa',
  'special-attack': 'Atq. Esp.',
  'special-defense': 'Def. Esp.',
  speed: 'Velocidade'
};

const formatSlugName = (rawName) => {
  if (!rawName) return '—';
  return rawName
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const fetchWithCache = async (url, cacheMap) => {
  if (cacheMap.has(url)) {
    return cacheMap.get(url);
  }
  const response = await fetch(url);
  if (response.status === 200) {
    const data = await response.json();
    cacheMap.set(url, data);
    return data;
  }
  return null;
};

const fetchPokemon = async (pokemon) => {
  const key = String(pokemon).trim().toLowerCase();
  const url = `https://pokeapi.co/api/v2/pokemon/${key}`;
  const data = await fetchWithCache(url, pokemonCache);
  if (data) {
    pokemonCache.set(`https://pokeapi.co/api/v2/pokemon/${data.id}`, data);
    pokemonCache.set(`https://pokeapi.co/api/v2/pokemon/${data.name}`, data);
  }
  return data;
};

const fetchTranslatedAbility = async (abilityObj) => {
  if (!abilityObj?.url) return formatSlugName(abilityObj?.name);

  const data = await fetchWithCache(abilityObj.url, abilityCache);
  if (data?.names) {
    const ptName = data.names.find(
      (n) => n.language.name === 'pt-BR' || n.language.name === 'pt'
    );
    if (ptName?.name) return ptName.name;
  }
  return formatSlugName(abilityObj.name);
};

const getPokemonSprite = (data, shiny = false) => {
  const animated = data?.sprites?.versions?.['generation-v']?.['black-white']?.animated;
  const artwork = data?.sprites?.other?.['official-artwork'];

  if (shiny) {
    return (
      animated?.front_shiny ||
      artwork?.front_shiny ||
      data?.sprites?.front_shiny ||
      animated?.front_default ||
      artwork?.front_default ||
      data?.sprites?.front_default ||
      ''
    );
  }

  return (
    animated?.front_default ||
    artwork?.front_default ||
    data?.sprites?.front_default ||
    ''
  );
};

const updateSpriteDisplay = () => {
  if (!currentPokemonData) return;

  const spriteUrl = getPokemonSprite(currentPokemonData, isShiny);
  if (spriteUrl) {
    pokemonImage.src = spriteUrl;
    pokemonImage.alt = currentPokemonData.name;
    pokemonImage.style.display = 'block';
  } else {
    pokemonImage.style.display = 'none';
  }

  btnShiny.textContent = isShiny ? '🌟 Shiny' : '✨ Normal';
  btnShiny.classList.toggle('active', isShiny);
};

const renderTypeBadges = (types) => {
  if (!Array.isArray(types) || types.length === 0) {
    pokemonTypes.innerHTML = '';
    return;
  }

  const badgesHtml = types
    .map((entry) => {
      const apiType = entry.type.name;
      const config = TYPE_CONFIG[apiType] || { label: apiType, slug: 'unknown' };
      return `<span class="type-badge type-${config.slug}">${config.label}</span>`;
    })
    .join('');

  pokemonTypes.innerHTML = `<span class="types-label">Tipo:</span> ${badgesHtml}`;
};

const renderStats = (stats) => {
  if (!Array.isArray(stats)) {
    statsList.innerHTML = '';
    return;
  }

  statsList.innerHTML = stats
    .map((item) => {
      const label = STAT_LABELS[item.stat.name] || item.stat.name;
      const value = item.base_stat;
      const percent = Math.min(100, Math.round((value / 200) * 100));

      return `
        <div class="stat-row">
          <span class="stat-name">${label}</span>
          <span class="stat-val">${value}</span>
          <div class="stat-bar-bg">
            <div class="stat-bar-fill" style="width: ${percent}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
};

const updateCryButton = (cryUrl) => {
  currentCryUrl = cryUrl || '';
  btnCry.disabled = !currentCryUrl;
};

const playCry = () => {
  if (!currentCryUrl) return;
  cryAudio.pause();
  cryAudio = new Audio(currentCryUrl);
  cryAudio.volume = 0.7;
  cryAudio.play().catch(() => {});
};

const clearPokemonDetails = () => {
  currentPokemonData = null;
  pokemonNumber.innerHTML = '';
  pokemonTypes.innerHTML = '';
  pokemonMeta.innerHTML = '';
  statsList.innerHTML = '';
  pokemonImage.style.display = 'none';
  updateCryButton('');
};

const renderPokemon = async (pokemon) => {
  pokemonName.innerHTML = 'Consultando...';
  clearPokemonDetails();

  const data = await fetchPokemon(pokemon);

  if (data) {
    currentPokemonData = data;
    searchPokemon = data.id;
    input.value = '';

    pokemonName.innerHTML = data.name;
    pokemonNumber.innerHTML = data.id;
    renderTypeBadges(data.types);
    renderStats(data.stats);
    updateSpriteDisplay();

    const cryUrl = data?.cries?.latest || data?.cries?.legacy || '';
    updateCryButton(cryUrl);

    const weightKg = typeof data.weight === 'number' ? `${(data.weight / 10).toFixed(1)} kg` : '—';
    const heightM = typeof data.height === 'number' ? `${(data.height / 10).toFixed(1)} m` : '—';
    const firstAbility = data?.abilities?.[0]?.ability;

    pokemonMeta.innerHTML = `
      <span><strong>Peso:</strong> ${weightKg}</span>
      <span><strong>Alt.:</strong> ${heightM}</span>
      <span><strong>Hab.:</strong> ${formatSlugName(firstAbility?.name)}</span>
    `;

    const translatedAbility = await fetchTranslatedAbility(firstAbility);

    if (currentPokemonData?.id === data.id) {
      pokemonMeta.innerHTML = `
        <span><strong>Peso:</strong> ${weightKg}</span>
        <span><strong>Alt.:</strong> ${heightM}</span>
        <span><strong>Hab.:</strong> ${translatedAbility}</span>
      `;
    }
  } else {
    pokemonName.innerHTML = 'Não encontrado ❌';
  }
};

btnShiny.addEventListener('click', () => {
  isShiny = !isShiny;
  updateSpriteDisplay();
});

btnStats.addEventListener('click', () => {
  statsOverlay.classList.toggle('hidden');
});

btnCloseStats.addEventListener('click', () => {
  statsOverlay.classList.add('hidden');
});

btnRandom.addEventListener('click', () => {
  const randomId = Math.floor(Math.random() * MAX_POKEMON_ID) + 1;
  renderPokemon(randomId);
});

btnCry.addEventListener('click', playCry);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = input.value.trim().toLowerCase();
  if (query) {
    renderPokemon(query);
  }
});

btnPrev.addEventListener('click', () => {
  if (searchPokemon > 1) {
    searchPokemon -= 1;
    renderPokemon(searchPokemon);
  }
});

btnNext.addEventListener('click', () => {
  searchPokemon += 1;
  renderPokemon(searchPokemon);
});

document.addEventListener('keydown', (event) => {
  if (document.activeElement === input) return;

  if (event.key === 'ArrowLeft' && searchPokemon > 1) {
    searchPokemon -= 1;
    renderPokemon(searchPokemon);
  } else if (event.key === 'ArrowRight') {
    searchPokemon += 1;
    renderPokemon(searchPokemon);
  } else if (event.key.toLowerCase() === 's') {
    isShiny = !isShiny;
    updateSpriteDisplay();
  } else if (event.key.toLowerCase() === 'c') {
    playCry();
  } else if (event.key === 'Escape') {
    statsOverlay.classList.add('hidden');
  }
});

renderPokemon(searchPokemon);
