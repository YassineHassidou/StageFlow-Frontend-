export const MAX_CV_FILE_SIZE = 5 * 1024 * 1024;
export const CV_FILE_ACCEPT = '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx'];

export function validateCv(file) {
  if (!file) return 'Veuillez choisir un fichier pour votre CV.';
  if (file.size === 0) return 'Le fichier CV ne doit pas être vide.';
  if (file.size > MAX_CV_FILE_SIZE) return 'La taille du CV ne doit pas dépasser 5 Mo.';
  if (file.name.length > 255) return 'Le nom du fichier CV ne doit pas dépasser 255 caractères.';
  const extensionIndex = file.name.lastIndexOf('.');
  const extension = file.name.slice(extensionIndex + 1).toLowerCase();
  if (extensionIndex <= 0 || !ALLOWED_EXTENSIONS.includes(extension)) return 'Le CV doit être au format PDF, DOC ou DOCX.';
  return '';
}

export function formatFileSize(size) {
  const options = { maximumFractionDigits: 2 };
  if (size < 1024) return `${size.toLocaleString('fr-FR')} o`;
  if (size < 1024 * 1024) return `${(size / 1024).toLocaleString('fr-FR', options)} Ko`;
  return `${(size / (1024 * 1024)).toLocaleString('fr-FR', options)} Mo`;
}

function downloadFilename(disposition, fallback) {
  const header = disposition || '';
  const extended = header.match(/(?:^|;)\s*filename\*\s*=\s*UTF-8'[^']*'([^;]+)/i);
  let filename;
  if (extended) {
    try { filename = decodeURIComponent(extended[1].trim()); }
    catch { /* Le nom non encodé ou celui du profil reste disponible. */ }
  }
  if (!filename) {
    const plain = header.match(/(?:^|;)\s*filename\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;]+))/i);
    filename = plain?.[1]?.replace(/\\(["\\])/g, '$1') ?? plain?.[2]?.trim();
    if (filename?.startsWith('=?')) filename = undefined;
  }
  const basename = (filename || fallback || '').split(/[\\/]/).pop().replace(/[\x00-\x1f\x7f]/g, '_').trim();
  return basename && basename !== '.' && basename !== '..' ? basename : 'cv';
}

export function downloadFile(blob, disposition, fallback) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = downloadFilename(disposition, fallback);
  try {
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }
  return link.download;
}

export async function readFileResponse(request) {
  try {
    const { data, headers } = await request;
    return { blob: data, disposition: headers['content-disposition'] };
  } catch (error) {
    const response = error?.response;
    if (response?.data instanceof Blob && response.data.type.includes('json')) {
      try { response.data = JSON.parse(await response.data.text()); }
      catch { /* Le code HTTP reste disponible même si le corps est illisible. */ }
    }
    throw error;
  }
}

export { downloadFile as downloadCvFile, readFileResponse as readCvResponse };
