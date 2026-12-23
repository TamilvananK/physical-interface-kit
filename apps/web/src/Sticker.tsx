import { useMemo } from "react";
import { encode } from "uqr";
import type { PID } from "../../../packages/schema/types.ts";
import { guideFirst } from "./links.ts";
import { appScope } from "./offline/shell.ts";
import { stickerUi } from "./strings.ts";

type Workflow = PID["workflows"][number];

export const stickerAddress = (m: PID, w: Workflow) => new URL(guideFirst(m, w.id), appScope()).href;

/** A copy running on this computer: its addresses mean nothing to a phone. */
export const onlyHere = () => /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(new URL(appScope()).hostname);

/** Level M still reads with up to 15% of the code dirty or scratched. The border of four squares is part of the code. */
function trace(address: string) {
  const { data, size } = encode(address, { ecc: "M", border: 4 });
  let path = "";
  data.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      const from = x;
      while (row[x]) x++;
      if (x > from) path += `M${from} ${y}h${x - from}v1H${from}z`;
    }
  });
  return { size, path };
}

export function QrCode({ address }: { address: string }) {
  const { size, path } = useMemo(() => trace(address), [address]);
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={stickerUi.code}>
      {/* Black on white in dark mode too. Many phones can't read a light code on a dark page. */}
      <path fill="#fff" d={`M0 0h${size}v${size}H0z`} />
      <path fill="#000" shapeRendering="crispEdges" d={path} />
    </svg>
  );
}

/** It gets cut off the sheet, so it names the device, the version and the guide by itself. */
export function Sticker({ m, w }: { m: PID; w: Workflow }) {
  const address = stickerAddress(m, w);
  return (
    <div className="sticker-row">
      <div className="sticker">
        <QrCode address={address} />
        <div>
          <strong>{m.device.model} · {m.device.variant} · v{m.packageVersion}</strong>
          <p>{w.title[m.device.defaultLocale]}</p>
          <p>{stickerUi.scan}</p>
          <p className="address">{address}</p>
          {onlyHere() && <p><strong>{stickerUi.onlyHere}</strong></p>}
        </div>
      </div>
      <p>{stickerUi.cut}</p>
    </div>
  );
}
