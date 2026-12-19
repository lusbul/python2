const UTF8 = new TextEncoder();
const RAW = 'https://raw.githubusercontent.com';
const GITHUB = 'https://github.com';
const API = 'https://api.github.com';
export const MAX_PY_BYTES = 256 * 1024;
export const MAX_REPO_FILES = 60;
const MAX_TREE_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 10000;
const MAX_ZIP_BYTES = 24 * 1024 * 1024;
const MAX_ZIP_FILES = 500;
const listedFiles = new Map();
const PORTABLE_NAME = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu;
const BAD_PART = /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>:"\\|?*]/u;

export function normalizePyName(name) {
  if (typeof name !== 'string') throw new Error('Вкажіть назву файла Python.');
  const value = name.trim().normalize('NFC');
  if (!/\.py$/iu.test(value) || /[/\\]/u.test(value) || BAD_PART.test(value)) {
    throw new Error('Потрібна назва файла з розширенням .py, без шляху до папки.');
  }
  let stem = value.slice(0, -3).trim().replace(/[^\p{L}\p{N}\p{M}_]+/gu, '_');
  if (!stem || !/[\p{L}\p{N}_]/u.test(stem)) throw new Error('Назва файла не може бути порожньою.');
  if (!/^[\p{L}_]/u.test(stem) || PORTABLE_NAME.test(stem)) stem = '_' + stem;
  return Array.from(stem).slice(0, 65).join('') + '.py';
}

function parseUrl(value, origins) {
  const candidate = String(value ?? '').trim();
  if (!candidate || candidate.length > 1800 || /[\u0000-\u001f\u007f\\]/u.test(candidate)) {
    throw new Error('Вставте повне HTTPS-посилання з GitHub.');
  }
  let url;
  try { url = new URL(candidate); }
  catch { throw new Error('Не вдалося прочитати посилання. Почніть його з https://.'); }
  if (!origins.includes(url.origin) || url.username || url.password) {
    throw new Error('Можна імпортувати лише з публічного GitHub (HTTPS), без пароля або токена.');
  }
  return url;
}
function pathSegments(pathname) {
  const chunks = pathname.replace(/^\//u, '').replace(/\/$/u, '').split('/');
  let parts;
  try { parts = chunks.map(p => decodeURIComponent(p)); }
  catch { throw new Error('Некоректно закодований шлях у посиланні.'); }
  if (parts.length > 65 || parts.some(p => !p || p.length > 255 || p === '.' || p === '..' || BAD_PART.test(p) || p.includes('/'))) {
    throw new Error('Некоректний шлях у посиланні на GitHub.');
  }
  return parts;
}
function repoParts(parts, stripGit = false) {
  const [owner, name] = parts;
  const repo = stripGit ? name?.replace(/\.git$/iu, '') : name;
  if (!owner || !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/u.test(owner) ||
      !repo || repo === '.' || repo === '..' || !/^[A-Za-z0-9_.-]{1,100}$/u.test(repo)) {
    throw new Error('Не розпізнано назву користувача або репозиторію GitHub.');
  }
  return [owner, repo];
}
const esc = encodeURIComponent;
const encodePath = segments => segments.map(esc).join('/');

function fileInfo(value) {
  const url = parseUrl(value, [GITHUB, RAW]);
  const parts = pathSegments(url.pathname);
  const [owner, repo] = repoParts(parts);
  // Raw can address a branch with slashes or an explicit refs/heads path. Keep all path segments.
  const github = url.origin === GITHUB;
  if ((github && (parts.length < 5 || parts[2] !== 'blob')) ||
      (!github && parts.length < 4)) {
    throw new Error('Вставте посилання на конкретний файл .py: відкрийте файл у GitHub та скопіюйте адресу.');
  }
  const filename = normalizePyName(parts.at(-1));
  const remainder = parts.slice(github ? 3 : 2);
  const raw = RAW + '/' + encodePath([owner, repo, ...remainder]);
  const source = (github ? GITHUB + '/' + encodePath([owner, repo, 'blob', ...remainder]) : raw);
  return { raw, filename, source, owner, repo, remainder };
}

function apiError(status, header, item) {
  if (status === 429 || (status === 403 && header.get('x-ratelimit-remaining') === '0')) {
    return new Error('Вичерпано тимчасовий ліміт запитів GitHub. Спробуйте пізніше або додайте файл .py із пристрою.');
  }
  if (status === 404 || status === 401 || status === 403) {
    return new Error(item === 'file'
      ? 'Файл не знайдено або він недоступний публічно. Перевірте посилання або додайте файл .py із пристрою.'
      : 'Репозиторій не знайдено або він не публічний. Перевірте адресу або додайте файли з пристрою.');
  }
  if (status === 409) return new Error('Репозиторій порожній. Спочатку додайте файл .py до GitHub.');
  return new Error('GitHub не відповів коректно (HTTP ' + status + '). Спробуйте ще раз або додайте файл із пристрою.');
}
function transportError(message) {
  return Object.assign(new Error(message), { transport: true });
}
async function readGitHub(url, { limit, item, json = false, accept, timeoutMs = TIMEOUT_MS }) {
  if (![RAW, API].includes(new URL(url).origin)) throw new Error('Неприпустима адреса GitHub.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const tooLarge = () => new Error(item === 'file'
    ? 'Файл завеликий. Максимум для одного файла .py — 256 КБ.'
    : 'Список файлів завеликий. Додайте окремі посилання на файли .py замість усього репозиторію.');
  let reader;
  try {
    let response;
    try {
      response = await fetch(url, {
        method: 'GET', credentials: 'omit', redirect: 'error', mode: 'cors',
        referrerPolicy: 'no-referrer', signal: controller.signal,
        ...(accept || json ? {headers:{Accept:accept || 'application/vnd.github+json'}} : {})
      });
    } catch {
      if (controller.signal.aborted) throw transportError('GitHub не відповів вчасно. Спробуйте ще раз.');
      throw transportError('Не вдалося з’єднатися з GitHub. Перевірте доступ до Інтернету або додайте .py з пристрою.');
    }
    if (!response.ok) throw apiError(response.status, response.headers, item);
    if (Number(response.headers.get('content-length')) > limit) {
      controller.abort();
      throw tooLarge();
    }
    if (!json && /(?:text\/html|application\/xhtml\+xml)/iu.test(response.headers.get('content-type') || '')) {
      throw new Error('За посиланням відкривається вебсторінка, а не текст програми .py.');
    }
    if (!response.body?.getReader) throw new Error('Цей браузер не підтримує імпорт із GitHub. Додайте файл .py із пристрою.');
    reader = response.body.getReader();
    let count = 0;
    const chunks = [];
    while (true) {
      let part;
      try { part = await reader.read(); }
      catch {
        throw new Error(controller.signal.aborted
          ? 'Імпорт не завершився за 10 с. Спробуйте ще раз.'
          : 'Читання відповіді GitHub перервано. Спробуйте ще раз.');
      }
      if (part.done) break;
      count += part.value.byteLength;
      if (count > limit) {
        controller.abort();
        throw tooLarge();
      }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(count);
    let offset = 0;
    for (const part of chunks) { bytes.set(part, offset); offset += part.byteLength; }
    let result;
    try { result = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch { throw new Error(item === 'file' ? 'Збережіть файл .py у кодуванні UTF‑8 та додайте його знову.' : 'GitHub повернув некоректний текст.'); }
    if (!json) return result;
    try { return JSON.parse(result); }
    catch { throw new Error('GitHub повернув не список файлів. Спробуйте додати їх за окремими посиланнями.'); }
  } finally {
    clearTimeout(timeout);
    reader?.releaseLock();
  }
}

export async function fetchPy(url) {
  const { raw, filename, source, owner, repo, remainder } = fileInfo(url);
  let code;
  try {
    code = await readGitHub(raw, { limit: MAX_PY_BYTES, item: 'file', timeoutMs: 7000 });
  } catch (error) {
    // Alternative official endpoint only when the raw host cannot be reached,
    // never after a permission denial, rate limit, or missing file.
    if (!error.transport) throw error;
    const known = listedFiles.get(source);
    const explicit = remainder[0] === 'refs' && (remainder[1] === 'heads' || remainder[1] === 'tags') && remainder.length >= 4;
    const i = explicit ? 3 : 1;
    const ref = known?.ref || remainder.slice(0, i).join('/');
    const path = known?.path || remainder.slice(i);
    const endpoint = API + '/repos/' + encodePath([owner, repo]) + '/contents/' + encodePath(path) + '?ref=' + esc(ref);
    code = await readGitHub(endpoint, { limit: MAX_PY_BYTES, item: 'file', accept:'application/vnd.github.raw+json' });
  }
  if (code.includes('\0')) throw new Error('Файл не схожий на текст Python. Додайте текстовий файл .py.');
  if (code.startsWith('version https://git-lfs.github.com/spec/v1\n')) {
    throw new Error('GitHub повернув службове посилання Git LFS замість коду. Додайте вихідний .py з пристрою.');
  }
  return { filename, code, url: source };
}

export async function listRepoPy(value) {
  const url = parseUrl(value, [GITHUB]);
  const parts = pathSegments(url.pathname);
  if (parts.length !== 2) throw new Error('Вставте адресу головної сторінки репозиторію GitHub: https://github.com/ім’я/репозиторій.');
  const [owner, repo] = repoParts(parts, true);
  const endpoint = API + '/repos/' + encodePath([owner, repo]);
  const info = await readGitHub(endpoint, { limit: 256 * 1024, item: 'repo', json: true });
  if (info.private !== false || info.visibility && info.visibility !== 'public') {
    throw new Error('Для імпорту потрібен публічний репозиторій. Приватні файли можна додати з пристрою.');
  }
  if (typeof info.default_branch !== 'string' || !info.default_branch || info.default_branch.length > 254) {
    throw new Error('GitHub не повідомив основну гілку. Додайте окремі файли або посилання на них.');
  }
  const ref = info.default_branch.split('/');
  if (ref.some(s => !s || s === '.' || s === '..' || BAD_PART.test(s))) {
    throw new Error('Некоректна назва основної гілки. Вставте посилання на окремий файл.');
  }
  const tree = await readGitHub(endpoint + '/git/trees/' + esc(info.default_branch) + '?recursive=1', {
    limit: MAX_TREE_BYTES, item: 'repo', json: true
  });
  if (!Array.isArray(tree.tree)) throw new Error('Не вдалося прочитати список файлів GitHub.');
  if (tree.truncated) throw new Error('Дерево GitHub неповне. Додавайте файли .py за окремими посиланнями.');
  const entries = [];
  for (const row of tree.tree) {
    if (row?.type !== 'blob' || !/^100(?:644|755)$/u.test(row.mode) ||
        typeof row.path !== 'string' || !/\.py$/iu.test(row.path) ||
        !Number.isSafeInteger(row.size) || row.size < 0 || row.size > MAX_PY_BYTES) continue;
    const file = row.path.split('/');
    if (file.length > 30 || file.some(s => !s || s === '.' || s === '..' || BAD_PART.test(s) || s.length > 255)) continue;
    try {
      const filename = normalizePyName(file.at(-1));
      entries.push({
        filename,
        url: GITHUB + '/' + encodePath([owner, repo, 'blob', ...ref, ...file]),
        path: row.path
      });
    } catch { /* Skip unusable file names, do not fetch anything yet. */ }
  }
  entries.sort((a, b) => {
    const depth = s => s.split('/').length;
    return depth(a.path) - depth(b.path) || a.path.localeCompare(b.path, 'uk');
  });
  // Optional signal for the UI; Array shape and iterator stay unchanged.
  const selected = entries.slice(0, MAX_REPO_FILES);
  for (const entry of selected) {
    listedFiles.set(entry.url, {ref: info.default_branch, path: entry.path.split('/')});
  }
  while (listedFiles.size > MAX_REPO_FILES * 4) listedFiles.delete(listedFiles.keys().next().value);
  Object.defineProperty(selected, 'limitReached', {value: entries.length > MAX_REPO_FILES, enumerable: false});
  return selected;
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let k = 0; k < 8; ++k) i = (i & 1) ? (0xedb88320 ^ (i >>> 1)) : i >>> 1;
  return i >>> 0;
});
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const value of bytes) crc = CRC_TABLE[(crc ^ value) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function zipPath(value) {
  if (typeof value !== 'string') throw new Error('Шлях файла в ZIP має бути текстом.');
  const s = value.normalize('NFC');
  if (s.length > 1024 || s.split('/').some(p =>
    !p || p === '.' || p === '..' || p.length > 200 || BAD_PART.test(p) ||
    /[. ]$/u.test(p) || PORTABLE_NAME.test(p))) {
    throw new Error('Не можна зберегти небезпечний або несумісний шлях у ZIP.');
  }
  return s;
}
function header(n) {
  const bytes = new Uint8Array(n);
  const dv = new DataView(bytes.buffer);
  return { bytes, u16: (i, v) => dv.setUint16(i, v, true), u32: (i, v) => dv.setUint32(i, v, true) };
}

/** Store regular UTF‑8-named files (ZIP 2.0, no compression). All bytes remain in this browser. */
export function zipFiles(entries) {
  if (!(entries instanceof Map) || entries.size > MAX_ZIP_FILES) {
    throw new Error('Неприпустимий список файлів ZIP. Максимум — 500 файлів.');
  }
  const local = [], central = [], used = new Set();
  let offset = 0, centerBytes = 0;
  for (const [path, value] of entries) {
    const name = zipPath(path);
    const portable = name.toLowerCase();
    if (used.has(portable)) throw new Error('У ZIP повторюється назва файла: ' + name);
    used.add(portable);
    const nameBytes = UTF8.encode(name);
    const data = typeof value === 'string' ? UTF8.encode(value) : value;
    if (!(data instanceof Uint8Array)) throw new Error('Не вдалося прочитати файл для ZIP: ' + name);
    if (offset + data.length + centerBytes > MAX_ZIP_BYTES) {
      throw new Error('Проєкт завеликий для ZIP (понад 24 МБ). Зменште зображення або кількість файлів.');
    }
    const crc = crc32(data);
    const h = header(30);
    h.u32(0, 0x04034b50); h.u16(4, 20); h.u16(6, 0x800);
    h.u16(12, 0x21); h.u32(14, crc); h.u32(18, data.length); h.u32(22, data.length);
    h.u16(26, nameBytes.length);
    local.push(h.bytes, nameBytes, data);
    const c = header(46);
    c.u32(0, 0x02014b50); c.u16(4, 20); c.u16(6, 20); c.u16(8, 0x800);
    c.u16(14, 0x21); c.u32(16, crc); c.u32(20, data.length); c.u32(24, data.length);
    c.u16(28, nameBytes.length); c.u32(42, offset);
    central.push(c.bytes, nameBytes);
    offset += 30 + nameBytes.length + data.length;
    centerBytes += 46 + nameBytes.length;
  }
  // Avoid ambiguous file-vs-directory entries when unpacking, even on case-insensitive systems.
  for (const name of used) {
    let i = name.indexOf('/');
    while (i !== -1) {
      if (used.has(name.slice(0, i))) throw new Error('Одна назва в ZIP використана і як файл, і як папка.');
      i = name.indexOf('/', i + 1);
    }
  }
  const end = header(22);
  end.u32(0, 0x06054b50); end.u16(8, entries.size); end.u16(10, entries.size);
  end.u32(12, centerBytes); end.u32(16, offset);
  return new Blob([...local, ...central, end.bytes], { type: 'application/zip' });
}
