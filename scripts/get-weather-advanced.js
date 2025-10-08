/**
 * Função para buscar dados do clima usando a API Open-Meteo
 * Framework TRACI:
 * Tarefa: Buscar dados do clima para uma cidade informada pelo usuário.
 * Papel: Node.js puro, sem dependências externas.
 * Público: Amigável para iniciantes, com comentários e tratamento de erros.
 * Criar: Saída JSON legível com dados do clima ou mensagem de erro.
 * Intenção: Usar geocoding para obter coordenadas, buscar clima por latitude/longitude, tratar erros e entradas inválidas.
 */

const https = require('https');
const { URL } = require('url');

// Função utilitária para buscar JSON via HTTPS
function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const opts = {
      hostname: u.hostname,
      path: u.pathname + u.search,
      protocol: u.protocol,
      method: 'GET',
      headers: {
        'User-Agent': 'node.js'
      }
    };
    https.get(opts, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve(json);
        } catch (err) {
          reject(new Error('Resposta inválida JSON'));
        }
      });
    }).on('error', err => reject(err));
  });
}

/**
 * Busca dados do clima para uma cidade
 * @param {string} city Nome da cidade
 * @returns {Promise<object>} Dados do clima ou erro
 */
async function getWeatherForCity(city) {
  if (!city || typeof city !== 'string' || city.trim().length === 0) {
    throw new Error('Nome da cidade inválido.');
  }
  // 1. Buscar coordenadas via geocoding
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`;
  const geo = await fetchJson(geoUrl);
  if (!geo || !geo.results || geo.results.length === 0) {
    throw new Error('Cidade não encontrada.');
  }
  const place = geo.results[0];
  const { latitude, longitude, name, country } = place;

  // 2. Buscar clima usando coordenadas
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&temperature_unit=celsius&windspeed_unit=kmh`;
  const weather = await fetchJson(weatherUrl);
  if (!weather || !weather.current_weather) {
    throw new Error('Não foi possível obter o clima atual para ' + name);
  }

  // 3. Retornar dados estruturados
  return {
    local: `${name}${country ? ', ' + country : ''}`,
    latitude,
    longitude,
    clima: weather.current_weather
  };
}

// Executa via linha de comando
async function main() {
  const city = process.argv.slice(2).join(' ').trim();
  if (!city) {
    console.error('Uso: node scripts/get-weather-advanced.js "Nome da Cidade"');
    process.exit(2);
  }
  try {
    const dados = await getWeatherForCity(city);
    console.log(JSON.stringify(dados, null, 2));
  } catch (err) {
    console.error('Erro:', err.message || err);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
/**
 * get-weather-advanced.js
 * - Recebe o nome de uma cidade como argumento
 * - Usa a API de Geocoding do Open-Meteo para obter latitude/longitude
 * - Usa a API Forecast do Open-Meteo para obter current_weather (por coordenadas)
 * - Imprime um JSON com local, coordenadas e dados atuais
 *
 * Uso:
 *   node scripts/get-weather-advanced.js "São Paulo"
 */

const https = require('https');

function fetchJsonWithTimeout(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'node.js' } }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 400) {
          return reject(new Error(`HTTP ${res.statusCode} from ${url}`));
        }
        try {
          const json = JSON.parse(data || '{}');
          resolve(json);
        } catch (err) {
          reject(new Error('Invalid JSON response'));
        }
      });
    });

    req.on('error', (err) => reject(err));

    const timer = setTimeout(() => {
      req.destroy();
      reject(new Error('Request timed out'));
    }, timeoutMs);

    req.on('close', () => clearTimeout(timer));
  });
}

async function geocode(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`;
  const json = await fetchJsonWithTimeout(url);
  if (!json || !Array.isArray(json.results) || json.results.length === 0) return null;
  return json.results[0];
}

async function fetchCurrentWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&temperature_unit=celsius&windspeed_unit=kmh`;
  return fetchJsonWithTimeout(url);
}

async function getWeatherForCity(city) {
  if (!city || typeof city !== 'string' || city.trim() === '') {
    throw new Error('City name must be a non-empty string');
  }

  const place = await geocode(city);
  if (!place) {
    const err = new Error('City not found via geocoding');
    err.code = 'CITY_NOT_FOUND';
    throw err;
  }

  const { latitude, longitude, name, country } = place;
  const weatherJson = await fetchCurrentWeather(latitude, longitude);
  if (!weatherJson) throw new Error('Empty weather response');

  const current = weatherJson.current_weather || null;

  return {
    place: {
      name: name,
      country: country || null,
      latitude,
      longitude,
      timezone: weatherJson.timezone || null
    },
    current_weather: current,
    raw: weatherJson
  };
}

// CLI runner
if (require.main === module) {
  (async () => {
    const city = process.argv.slice(2).join(' ').trim();
    if (!city) {
      console.error('Usage: node scripts/get-weather-advanced.js "City name"');
      process.exit(2);
    }

    try {
      const out = await getWeatherForCity(city);
      console.log(JSON.stringify(out, null, 2));
    } catch (err) {
      console.error('Error:', err.message || err);
      process.exit(1);
    }
  })();
}

module.exports = { getWeatherForCity };
