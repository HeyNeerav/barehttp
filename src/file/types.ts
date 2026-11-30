// export function open(path: string, flags?: string): Promise<FileHandle>;

export interface FileReadResult {
  bytesRead: number;
  buffer: Buffer;
}

export interface FileReadOptions {
  buffer?: Buffer;
  offset?: number | null;
  length?: number | null;
  position?: number | null;
}

export interface Stats {
  isFile(): boolean;
  isDirectory(): boolean;
  isSymLink(): boolean;
  size: number;
  mtime: Date;
  ctime: Date;
}

export interface FileHandle {
  read(options?: FileReadOptions): Promise<FileReadResult>;
  // write(buffer: Buffer, offset?: number, length?: number, position?: number): Promise<number>;
  close(): Promise<void>;
  stat(): Promise<Stats>;
}