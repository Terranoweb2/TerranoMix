// IndexedDB service for persistent file storage
// This allows videos/images to persist even after browser/tab closure

const DB_NAME = 'terranomix-files';
const DB_VERSION = 1;
const STORE_NAME = 'media-files';

interface StoredFile {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  blob: Blob;
  createdAt: number;
}

class IndexedDBService {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  // Initialize database
  async init(): Promise<void> {
    if (this.db) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('IndexedDB error:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('IndexedDB initialized successfully');
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object store if it doesn't exist
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const objectStore = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          objectStore.createIndex('fileName', 'fileName', { unique: false });
          objectStore.createIndex('createdAt', 'createdAt', { unique: false });
          console.log('IndexedDB object store created');
        }
      };
    });

    return this.initPromise;
  }

  // Save a file to IndexedDB
  async saveFile(id: string, file: File): Promise<string> {
    await this.init();
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const objectStore = transaction.objectStore(STORE_NAME);

      const storedFile: StoredFile = {
        id,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        blob: file,
        createdAt: Date.now(),
      };

      const request = objectStore.put(storedFile);

      request.onsuccess = () => {
        console.log(`File saved to IndexedDB: ${file.name} (ID: ${id})`);
        resolve(id);
      };

      request.onerror = () => {
        console.error('Error saving file to IndexedDB:', request.error);
        reject(request.error);
      };
    });
  }

  // Get a file from IndexedDB
  async getFile(id: string): Promise<File | null> {
    await this.init();
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const objectStore = transaction.objectStore(STORE_NAME);
      const request = objectStore.get(id);

      request.onsuccess = () => {
        const storedFile = request.result as StoredFile | undefined;
        if (storedFile) {
          // Convert Blob back to File
          const file = new File([storedFile.blob], storedFile.fileName, {
            type: storedFile.fileType,
          });
          console.log(`File retrieved from IndexedDB: ${storedFile.fileName} (ID: ${id})`);
          resolve(file);
        } else {
          console.warn(`File not found in IndexedDB: ${id}`);
          resolve(null);
        }
      };

      request.onerror = () => {
        console.error('Error retrieving file from IndexedDB:', request.error);
        reject(request.error);
      };
    });
  }

  // Delete a file from IndexedDB
  async deleteFile(id: string): Promise<void> {
    await this.init();
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const objectStore = transaction.objectStore(STORE_NAME);
      const request = objectStore.delete(id);

      request.onsuccess = () => {
        console.log(`File deleted from IndexedDB: ${id}`);
        resolve();
      };

      request.onerror = () => {
        console.error('Error deleting file from IndexedDB:', request.error);
        reject(request.error);
      };
    });
  }

  // Get all stored files (for debugging/cleanup)
  async getAllFiles(): Promise<StoredFile[]> {
    await this.init();
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const objectStore = transaction.objectStore(STORE_NAME);
      const request = objectStore.getAll();

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  // Clear all files (for cleanup)
  async clearAll(): Promise<void> {
    await this.init();
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const objectStore = transaction.objectStore(STORE_NAME);
      const request = objectStore.clear();

      request.onsuccess = () => {
        console.log('All files cleared from IndexedDB');
        resolve();
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  // Get database size estimation
  async getStorageEstimate(): Promise<{ usage: number; quota: number } | null> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      return {
        usage: estimate.usage || 0,
        quota: estimate.quota || 0,
      };
    }
    return null;
  }
}

// Singleton instance
export const indexedDBService = new IndexedDBService();
