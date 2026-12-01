import {
  BlobWriter,
  ZipWriter,
  Uint8ArrayReader,
} from "@zip.js/zip.js/lib/zip-core-native.js";
import { packageDigest } from "./shared.ts";

// Callers supply the bounded, validated file set from authoring or verified storage.
export async function writePackageFiles(
  files: ReadonlyMap<string, Uint8Array>,
) {
  const digest = await packageDigest(files);
  const writer = new ZipWriter(new BlobWriter("application/zip"), {
    useWebWorkers: false,
    level: 0,
    dataDescriptor: false,
  });
  for (const path of [...files.keys()].sort())
    await writer.add(path, new Uint8ArrayReader(files.get(path)!));
  const comment = Uint8Array.from(
    new TextEncoder().encode("pid-sha256=" + digest),
  );
  return writer.close(comment);
}
