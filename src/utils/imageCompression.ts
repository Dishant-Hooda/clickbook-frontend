import imageCompression from "browser-image-compression";

export type CompressImageOptions = {
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
  initialQuality?: number;
  fileType?: string;
};

const DEFAULT_OPTIONS: Required<CompressImageOptions> = {
  maxSizeMB: 0.4,          // ~400 KB
  maxWidthOrHeight: 1920,  // full HD max
  initialQuality: 0.85,    // visually lossless
  fileType: "image/webp",
};

export async function compressImage(
  file: File,
  options: CompressImageOptions = {}
): Promise<File> {
  const config = {
    ...DEFAULT_OPTIONS,
    ...options,
    useWebWorker: true,
  };

  try {
    const compressedBlob = await imageCompression(file, config);

    const newName = file.name.replace(/\.\w+$/, ".webp");

    return new File([compressedBlob], newName, {
      type: config.fileType,
      lastModified: Date.now(),
    });
  } catch (error) {
    console.error("Image compression failed:", error);
    return file; // safe fallback
  }
}
