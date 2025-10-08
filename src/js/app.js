const form = document.getElementById('searchForm');
const input = document.getElementById('cityInput');
const statusEl = document.getElementById('status');
const resultEl = document.getElementById('result');
const placeEl = document.getElementById('place');
const weatherEl = document.getElementById('weather');

const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

function setStatus(text){
  statusEl.textContent = text || '';
}

function showResult(placeName, data){
  placeEl.textContent = placeName;
  weatherEl.innerHTML = '';

  const temp = document.createElement('div');
  temp.className = 'temp';
  temp.textContent = data.temperature !== undefined ? `${Math.round(data.temperature)}°C` : '—';

  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.innerHTML = `Vento: ${data.windspeed ?? '—'} km/h<br/>Condição: ${data.weather ?? '—'}`;

  weatherEl.appendChild(temp);
  weatherEl.appendChild(meta);
  resultEl.classList.remove('hidden');
}

async function geocode(city){
  const url = `${GEOCODE_URL}?name=${encodeURIComponent(city)}&count=5&language=pt&format=json`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Erro na geocodificação');
  const json = await res.json();
  return json.results && json.results.length ? json.results[0] : null;
}

async function fetchWeather(lat, lon){
  const url = `${WEATHER_URL}?latitude=${lat}&longitude=${lon}&current_weather=true&temperature_unit=celsius&windspeed_unit=kmh`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Erro ao buscar clima');
  return res.json();
}

function mapWeatherCodeToText(code){
  const map = {
    0: 'Céu limpo',
    1: 'Principalmente limpo',
    2: 'Parcialmente nublado',
    3: 'Nublado',
    45: 'Neblina',
    48: 'Neblina com depósitos de gelo',
    51: 'Chuvisco leve',
    53: 'Chuvisco moderado',
    55: 'Chuvisco forte',
    61: 'Chuva fraca',
    63: 'Chuva moderada',
    65: 'Chuva forte',
    80: 'Chuva de verão',
    95: 'Trovoadas'
  };
  return map[code] || `Código ${code}`;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const city = input.value.trim();
  if(!city) return;

  setStatus('Buscando coordenadas...');
  resultEl.classList.add('hidden');

  try{
    const place = await geocode(city);
    if(!place){
      setStatus('Cidade não encontrada. Tente outro nome.');
      return;
    }

    setStatus(`Encontrado: ${place.name}, buscando clima...`);
    const w = await fetchWeather(place.latitude, place.longitude);
    const current = w.current_weather || {};

    showResult(`${place.name}${place.country ? ', ' + place.country : ''}`, {
      temperature: current.temperature,
      windspeed: current.windspeed,
      weather: mapWeatherCodeToText(current.weathercode)
    });
    setStatus('Dados atualizados');
  }catch(err){
    console.error(err);
    setStatus('Erro: ' + err.message);
  }
});
