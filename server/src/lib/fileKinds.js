import path from 'node:path';

/**
 * Every file kind the library labels and previews.
 *
 * The library accepts any file at all — the tables below only decide how a file
 * is labelled, coloured and whether the browser can show it. Anything unknown
 * still uploads fine and lands in OTHER (badged with its own extension).
 */

export const KINDS = [
  'PDF',
  'DOC',
  'TEXT',
  'CODE',
  'NOTEBOOK',
  'SLIDES',
  'SHEET',
  'DATA',
  'REPORT',
  'IMAGE',
  'AUDIO',
  'VIDEO',
  'ARCHIVE',
  'BOOK',
  'MODEL',
  'DESIGN',
  'CAD',
  'FONT',
  'EXEC',
  'OTHER',
];

/** extension → kind. Anything missing falls through to OTHER. */
const GROUPS = {
  PDF: ['pdf', 'pdfa', 'xps', 'oxps'],

  DOC: [
    'doc', 'docx', 'docm', 'dot', 'dotx', 'odt', 'ott', 'rtf', 'pages', 'wpd', 'wps',
    'abw', 'hwp', 'hwpx', 'one', 'fodt', 'sxw', 'uot',
  ],

  TEXT: [
    'txt', 'text', 'md', 'markdown', 'mdx', 'rst', 'log', 'nfo', 'org', 'adoc', 'asciidoc',
    'tex', 'latex', 'bib', 'sty', 'cls', 'srt', 'vtt', 'sub', 'lrc', 'diff', 'patch', 'me',
    'readme', 'license', 'changelog', 'qmd',
  ],

  CODE: [
    'js', 'mjs', 'cjs', 'jsx', 'ts', 'mts', 'cts', 'tsx', 'vue', 'svelte', 'astro',
    'html', 'htm', 'xhtml', 'css', 'scss', 'sass', 'less', 'styl',
    'py', 'pyi', 'pyw', 'r', 'rmd', 'rscript', 'jl', 'm', 'mm', 'matlab',
    'java', 'kt', 'kts', 'scala', 'groovy', 'gradle', 'clj', 'cljs', 'cs', 'csx', 'fs', 'vb',
    'c', 'h', 'cc', 'cpp', 'cxx', 'hpp', 'hh', 'hxx', 'ino', 'm', 'rs', 'go', 'zig', 'nim',
    'rb', 'php', 'pl', 'pm', 'lua', 'tcl', 'dart', 'swift', 'sol', 'asm', 's', 'v', 'vhd', 'vhdl',
    'sh', 'bash', 'zsh', 'fish', 'ksh', 'ps1', 'psm1', 'bat', 'cmd', 'awk', 'sed',
    'sql', 'psql', 'plsql', 'graphql', 'gql', 'proto', 'thrift',
    'json5', 'hjson', 'toml', 'ini', 'cfg', 'conf', 'config', 'properties', 'env',
    'yaml', 'yml', 'xml', 'xsd', 'xsl', 'xslt', 'dtd', 'plist', 'manifest',
    'dockerfile', 'makefile', 'mk', 'cmake', 'bazel', 'bzl', 'tf', 'tfvars', 'hcl', 'nix',
    'gitignore', 'gitattributes', 'editorconfig', 'npmrc', 'babelrc', 'eslintrc',
  ],

  NOTEBOOK: ['ipynb'],

  SLIDES: ['ppt', 'pptx', 'pptm', 'pot', 'potx', 'pps', 'ppsx', 'odp', 'otp', 'key', 'sldx', 'sldm', 'pez'],

  SHEET: [
    'xls', 'xlsx', 'xlsm', 'xlsb', 'xlt', 'xltx', 'xltm', 'ods', 'ots', 'numbers',
    'csv', 'tsv', 'tab', 'psv', 'fods', 'gnumeric',
  ],

  DATA: [
    'json', 'jsonl', 'ndjson', 'geojson', 'topojson',
    'parquet', 'avro', 'orc', 'arrow', 'feather', 'ipc',
    'sav', 'zsav', 'dta', 'por', 'sas7bdat', 'sas7bcat', 'xpt', 'rds', 'rdata', 'rda', 'jmp',
    'sqlite', 'sqlite3', 'db', 'db3', 'mdb', 'accdb', 'duckdb', 'h5', 'hdf5', 'nc', 'netcdf',
    'bag', 'mcap', 'pcap', 'pcapng',
  ],

  /** Power BI / Tableau / drawing report files — no browser renders them, they download. */
  REPORT: ['pbix', 'pbit', 'pbip', 'rdl', 'rds', 'rsd', 'twb', 'twbx', 'tds', 'tdsx', 'qvw', 'qvf', 'qvd', 'vfpx', 'drawio', 'lookml'],

  IMAGE: [
    'png', 'jpg', 'jpeg', 'jpe', 'jfif', 'webp', 'avif', 'gif', 'bmp', 'dib', 'tif', 'tiff',
    'svg', 'ico', 'cur', 'heic', 'heif', 'jxl', 'psd', 'psb', 'xcf', 'jp2', 'raw', 'cr2', 'nef', 'dng',
  ],

  AUDIO: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'flac', 'wma', 'aiff', 'aif', 'amr', 'mid', 'midi', 'weba'],

  VIDEO: ['mp4', 'm4v', 'webm', 'ogv', 'mov', 'avi', 'mkv', 'wmv', 'flv', 'mpg', 'mpeg', '3gp', 'mts', 'm2ts'],

  ARCHIVE: [
    'zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'tbz', 'xz', 'txz', 'zst', 'lz', 'lzma',
    'iso', 'cab', 'arj', 'cpio', 'jar', 'war', 'ear', 'apk', 'aab', 'ipa', 'dmg', 'rpm', 'deb', 'msix',
  ],

  BOOK: ['epub', 'mobi', 'azw', 'azw3', 'kfx', 'fb2', 'djvu', 'cbz', 'cbr', 'ibooks', 'lit', 'prc', 'pdb'],

  MODEL: [
    'pt', 'pth', 'ckpt', 'onnx', 'safetensors', 'pkl', 'pickle', 'joblib', 'npy', 'npz',
    'mat', 'gguf', 'ggml', 'tflite', 'mlmodel', 'msgpack',
  ],

  DESIGN: ['fig', 'sketch', 'xd', 'ai', 'indd', 'indb', 'afdesign', 'afphoto', 'afpub', 'cdr', 'graffle', 'ase', 'blend', 'c4d', 'max', 'ma', 'mb'],

  CAD: [
    'dwg', 'dxf', 'dwf', 'dgn', 'step', 'stp', 'iges', 'igs', 'stl', '3mf', 'amf', 'scad',
    'sldprt', 'sldasm', 'slddrw', 'ipt', 'iam', 'catpart', 'catproduct', 'prt', 'asm', 'f3d', 'f3z',
    'gcode', 'skp', 'rvt', 'ifc', 'obj', 'fbx', 'gltf', 'glb', '3ds', 'dae', 'ply',
  ],

  FONT: ['ttf', 'otf', 'woff', 'woff2', 'eot', 'ttc', 'dfont', 'pfb', 'pfa'],

  EXEC: [
    'exe', 'msi', 'msix', 'msixbundle', 'appx', 'app', 'pkg', 'run', 'appimage', 'bin', 'com', 'scr',
    'dll', 'so', 'dylib', 'elf', 'o', 'a', 'lib', 'class', 'pyc', 'pyo', 'wasm',
  ],
};

/** extension → kind, built from the groups above. */
export const KIND_BY_EXTENSION = {};
for (const [kind, extensions] of Object.entries(GROUPS)) {
  for (const extension of extensions) {
    const key = extension.toLowerCase();
    // First group to claim an extension wins, so order above is the priority.
    if (!(key in KIND_BY_EXTENSION)) KIND_BY_EXTENSION[key] = kind;
  }
}

/** Content types worth spelling out — browsers need these to preview a file. */
const MIME_BY_EXTENSION = {
  pdf: 'application/pdf',

  json: 'application/json', jsonl: 'application/x-ndjson', ndjson: 'application/x-ndjson', geojson: 'application/geo+json',
  ipynb: 'application/x-ipynb+json',
  xml: 'application/xml', svg: 'image/svg+xml',

  txt: 'text/plain', text: 'text/plain', md: 'text/markdown', markdown: 'text/markdown',
  csv: 'text/csv', tsv: 'text/tab-separated-values', log: 'text/plain', tex: 'text/x-tex',
  html: 'text/html', htm: 'text/html', css: 'text/css',
  js: 'text/javascript', mjs: 'text/javascript', jsx: 'text/javascript', ts: 'text/typescript', tsx: 'text/typescript',
  py: 'text/x-python', sql: 'text/x-sql', yaml: 'text/yaml', yml: 'text/yaml', toml: 'text/x-toml',
  sh: 'text/x-shellscript', bash: 'text/x-shellscript', ps1: 'text/x-powershell',
  rtf: 'application/rtf',

  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jpe: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', ico: 'image/x-icon',
  tif: 'image/tiff', tiff: 'image/tiff', heic: 'image/heic', heif: 'image/heif',

  mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg',
  oga: 'audio/ogg', opus: 'audio/opus', flac: 'audio/flac', weba: 'audio/webm', midi: 'audio/midi',

  mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime',
  mkv: 'video/x-matroska', avi: 'video/x-msvideo', mpg: 'video/mpeg', mpeg: 'video/mpeg', '3gp': 'video/3gpp',

  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  epub: 'application/epub+zip', zip: 'application/zip',
  pbix: 'application/x-pbix',
};

/** Extensions the browser can show as text without downloading. */
const TEXT_PREVIEW = new Set([
  'txt', 'text', 'md', 'markdown', 'mdx', 'rst', 'log', 'nfo', 'org', 'adoc', 'asciidoc',
  'tex', 'latex', 'bib', 'srt', 'vtt', 'diff', 'patch',
  'json', 'jsonl', 'ndjson', 'json5', 'geojson', 'topojson', 'xml', 'xsd', 'xsl', 'xslt', 'yaml', 'yml',
  'toml', 'ini', 'cfg', 'conf', 'config', 'properties', 'env', 'plist',
  'js', 'mjs', 'cjs', 'jsx', 'ts', 'mts', 'cts', 'tsx', 'vue', 'svelte',
  'html', 'htm', 'css', 'scss', 'sass', 'less',
  'py', 'pyi', 'r', 'rmd', 'jl', 'm', 'java', 'kt', 'scala', 'groovy', 'cs', 'fs', 'vb',
  'c', 'h', 'cc', 'cpp', 'cxx', 'hpp', 'hh', 'rs', 'go', 'zig', 'nim', 'rb', 'php', 'pl', 'lua',
  'dart', 'swift', 'sol', 'sh', 'bash', 'zsh', 'fish', 'ps1', 'bat', 'cmd', 'awk', 'sed',
  'sql', 'graphql', 'gql', 'proto', 'tf', 'tfvars', 'hcl', 'nix', 'gradle', 'mk', 'cmake',
  'dockerfile', 'makefile', 'gitignore', 'gitattributes', 'editorconfig',
]);

/** Extensions shown as a table instead of raw text. */
const TABLE_PREVIEW = new Set(['csv', 'tsv', 'tab', 'psv']);

export const PREVIEW = {
  PDF: 'pdf',
  IMAGE: 'image',
  AUDIO: 'audio',
  VIDEO: 'video',
  TEXT: 'text',
  NOTEBOOK: 'notebook',
  TABLE: 'table',
  NONE: 'none',
};

export function extensionOf(filename) {
  return path.extname(String(filename ?? '')).replace(/^\./, '').toLowerCase();
}

/** How the client should label a file. Unknown extensions are still accepted. */
export function kindOf(filename) {
  return KIND_BY_EXTENSION[extensionOf(filename)] ?? 'OTHER';
}

/** Best content type we can give the browser for this file. */
export function mimeTypeFor(filename, reported) {
  const ext = extensionOf(filename);
  const known = MIME_BY_EXTENSION[ext];
  if (known) return known;

  const type = String(reported ?? '').trim().toLowerCase();
  if (type && type !== 'application/octet-stream') return type;
  return 'application/octet-stream';
}

/** What (if anything) the web client can render for this file. */
export function previewModeFor(filename, kind = kindOf(filename), mime = '') {
  const ext = extensionOf(filename);

  if (ext === 'pdf' || kind === 'PDF') return PREVIEW.PDF;
  if (kind === 'NOTEBOOK') return PREVIEW.NOTEBOOK;
  if (kind === 'IMAGE') return PREVIEW.IMAGE;
  if (kind === 'AUDIO') return PREVIEW.AUDIO;
  if (kind === 'VIDEO') return PREVIEW.VIDEO;
  if (TABLE_PREVIEW.has(ext)) return PREVIEW.TABLE;
  if (kind === 'TEXT') return PREVIEW.TEXT;
  if (kind === 'CODE') return TEXT_PREVIEW.has(ext) ? PREVIEW.TEXT : PREVIEW.NONE;
  if (TEXT_PREVIEW.has(ext)) return PREVIEW.TEXT;

  if (/^text\//.test(String(mime)) || /^application\/(json|xml|x-yaml|yaml)/.test(String(mime))) {
    return PREVIEW.TEXT;
  }
  return PREVIEW.NONE;
}

/** True when the API may serve the bytes inline instead of as a download. */
export function isInlineSafe(filename, kind, mime) {
  return previewModeFor(filename, kind, mime) !== PREVIEW.NONE;
}
