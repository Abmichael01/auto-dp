declare module 'tail' {
    import { EventEmitter } from 'events';
  
    export interface TailOptions {
      separator?: string | RegExp;
      fsWatchOptions?: any;
      follow?: boolean;
      logger?: any;
      encoding?: string;
      useWatchFile?: boolean;
      fromBeginning?: boolean;
    }
  
    export class Tail extends EventEmitter {
      constructor(filename: string, options?: TailOptions);
      watch(): void;
      unwatch(): void;
    }
  }
