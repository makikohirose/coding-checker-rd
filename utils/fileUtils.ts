import { FileData } from "../types";
import JSZip from "jszip";

export const readFile = (file: File): Promise<FileData> => {
  return new Promise((resolve, reject) => {
    const isPdf = file.type === 'application/pdf';
    const isImage = file.type.startsWith('image/');
    // Treat unknown types as text for code files (e.g., .ts, .json often have no type in some browsers)
    // but ensure we don't try to read actual binaries as text.
    
    if (isPdf || isImage) {
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            name: file.name,
            content: reader.result as ArrayBuffer,
            type: file.type,
            size: file.size
          });
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    } else {
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            name: file.name,
            content: reader.result as string,
            type: file.type || 'text/plain',
            size: file.size
          });
        };
        reader.onerror = reject;
        reader.readAsText(file);
    }
  });
};

export const processDroppedFiles = async (files: FileList | null): Promise<FileData[]> => {
  if (!files) return [];
  let allFiles: FileData[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    
    // Handle ZIP files
    // Check by extension is robust for drag/drop where MIME might be missing
    if (file.name.toLowerCase().endsWith('.zip') || file.type.includes('zip')) {
      try {
        const zip = await JSZip.loadAsync(file);
        const zipFilePromises: Promise<FileData | null>[] = [];
        
        zip.forEach((relativePath, zipEntry) => {
           // Skip directories and hidden files (Mac)
           if (zipEntry.dir || zipEntry.name.startsWith('__MACOSX') || zipEntry.name.split('/').pop()?.startsWith('.')) {
             return;
           }

           const promise = async () => {
              const name = zipEntry.name;
              const ext = name.split('.').pop()?.toLowerCase();
              const isBinary = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'ico', 'woff', 'woff2', 'ttf', 'otf', 'eot'].includes(ext || '');
              
              if (isBinary) {
                  const content = await zipEntry.async('arraybuffer');
                  let mimeType = 'application/octet-stream';
                  if (ext === 'pdf') mimeType = 'application/pdf';
                  else if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'ico'].includes(ext || '')) mimeType = `image/${ext === 'jpg' ? 'jpeg' : ext}`;

                  return {
                      name: name,
                      content: content,
                      type: mimeType,
                      size: content.byteLength
                  };
              } else {
                  const content = await zipEntry.async('string');
                  return {
                      name: name,
                      content: content,
                      type: 'text/plain',
                      size: content.length
                  };
              }
           };
           zipFilePromises.push(promise());
        });
        
        const results = await Promise.all(zipFilePromises);
        allFiles = allFiles.concat(results.filter((f): f is FileData => f !== null));
        
      } catch (error) {
        console.error("Error unzipping file:", error);
        alert(`ZIPファイルの解凍に失敗しました: ${file.name} - ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    } 
    // Handle regular files
    else if (!file.name.startsWith('.')) {
        allFiles.push(await readFile(file));
    }
  }
  return allFiles;
};
