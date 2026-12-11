declare module "utif" {
  export interface UtifIfd {
    width: number;
    height: number;
    [key: string]: unknown;
  }
  export function decode(buffer: ArrayBufferLike): UtifIfd[];
  export function decodeImage(
    buffer: ArrayBufferLike,
    ifd: UtifIfd,
    ifds?: UtifIfd[]
  ): void;
  export function toRGBA8(ifd: UtifIfd): Uint8Array;
  export function encodeImage(
    rgba: ArrayBufferView | ArrayBuffer,
    width: number,
    height: number,
    metadata?: Record<string, unknown>
  ): ArrayBuffer;
  export function encode(ifds: Array<Record<string, unknown>>): ArrayBuffer;
}
