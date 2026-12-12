"use client";
// Small visual pieces shared by the founder screens: illustrated avatars and link previews.
import { useState } from "react";
import { avatarUri, TINT } from "@/lib/avatar";
import { byId } from "@/lib/org";

export function Avatar({ id, size = 28, name, dept }: { id: string; size?: number; name?: string; dept?: string }) {
  const p = byId.get(id);
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="avatar" src={avatarUri(id, TINT[dept ?? p?.dept ?? "ceo"])} width={size} height={size} alt={name ?? p?.name ?? ""} style={{ width: size, height: size, borderRadius: "50%", flex: "none" }} />;
}

export function Preview({ url, title }: { url: string; title: string }) {
  const [ok, setOk] = useState(true);
  if (!ok) return null;
  return (
    <a className="preview" href={url} target="_blank" rel="noreferrer" aria-hidden="true" tabIndex={-1}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/preview?u=${encodeURIComponent(url)}&t=${encodeURIComponent(title)}`} alt="" loading="lazy" onError={() => setOk(false)} />
    </a>
  );
}
