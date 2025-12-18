import JSZip from 'jszip';
import { type Preset, type SerializedSource } from '../stores/presetsStore';

export interface BundleManifest {
  version: string;
  preset: Preset;
  mediaFiles: {
    sourceId: string;
    originalPath: string;
    bundlePath: string;
    type: 'video' | 'image' | 'audio';
  }[];
}

// Helper to fetch blob from URL (works with blob URLs and file URLs)
async function fetchAsBlob(url: string): Promise<Blob | null> {
  try {
    // Handle blob URLs
    if (url.startsWith('blob:')) {
      const response = await fetch(url);
      return response.blob();
    }

    // Handle file:// URLs (Electron)
    if (url.startsWith('file://')) {
      const response = await fetch(url);
      return response.blob();
    }

    // Handle regular URLs
    const response = await fetch(url);
    return response.blob();
  } catch (error) {
    console.error('Failed to fetch media:', url, error);
    return null;
  }
}

// Get file extension from URL or path
function getExtension(url: string): string {
  const cleanUrl = url.split('?')[0].split('#')[0];
  const match = cleanUrl.match(/\.([a-zA-Z0-9]+)$/);
  return match ? match[1].toLowerCase() : 'bin';
}

// Export preset as a bundle (.tmzip)
export async function exportPresetAsBundle(preset: Preset): Promise<Blob> {
  const zip = new JSZip();
  const mediaFiles: BundleManifest['mediaFiles'] = [];
  const modifiedPreset = { ...preset, sources: [...preset.sources] };

  // Collect all media files
  for (let i = 0; i < preset.sources.length; i++) {
    const source = preset.sources[i];
    let mediaUrl: string | undefined;
    let mediaType: 'video' | 'image' | 'audio' | undefined;

    if (source.type === 'video' && source.videoUrl) {
      mediaUrl = source.videoUrl;
      mediaType = 'video';
    } else if (source.type === 'image' && source.imageUrl) {
      mediaUrl = source.imageUrl;
      mediaType = 'image';
    }

    if (mediaUrl && mediaType) {
      const blob = await fetchAsBlob(mediaUrl);
      if (blob) {
        const ext = getExtension(mediaUrl);
        const bundlePath = `media/${source.id}.${ext}`;

        // Add file to zip
        zip.file(bundlePath, blob);

        // Track in manifest
        mediaFiles.push({
          sourceId: source.id,
          originalPath: mediaUrl,
          bundlePath,
          type: mediaType,
        });

        // Update source to use relative path in bundle
        const modifiedSource = { ...source };
        if (mediaType === 'video') {
          modifiedSource.videoUrl = bundlePath;
        } else if (mediaType === 'image') {
          modifiedSource.imageUrl = bundlePath;
        }
        modifiedPreset.sources[i] = modifiedSource;
      }
    }
  }

  // Create manifest
  const manifest: BundleManifest = {
    version: '1.0',
    preset: modifiedPreset,
    mediaFiles,
  };

  // Add manifest to zip
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  // Generate zip blob
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

// Import preset from a bundle (.tmzip)
export async function importPresetFromBundle(file: File): Promise<Preset | null> {
  try {
    const zip = await JSZip.loadAsync(file);

    // Read manifest
    const manifestFile = zip.file('manifest.json');
    if (!manifestFile) {
      console.error('Bundle missing manifest.json');
      return null;
    }

    const manifestJson = await manifestFile.async('string');
    const manifest: BundleManifest = JSON.parse(manifestJson);
    const preset = manifest.preset;

    // Process media files - create blob URLs
    for (const mediaInfo of manifest.mediaFiles) {
      const mediaFile = zip.file(mediaInfo.bundlePath);
      if (mediaFile) {
        const blob = await mediaFile.async('blob');
        const blobUrl = URL.createObjectURL(blob);

        // Find and update the source
        const sourceIndex = preset.sources.findIndex(s => s.id === mediaInfo.sourceId);
        if (sourceIndex !== -1) {
          const source = preset.sources[sourceIndex];
          if (mediaInfo.type === 'video') {
            source.videoUrl = blobUrl;
          } else if (mediaInfo.type === 'image') {
            source.imageUrl = blobUrl;
          }
        }
      }
    }

    return preset;
  } catch (error) {
    console.error('Failed to import bundle:', error);
    return null;
  }
}
