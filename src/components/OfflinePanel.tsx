"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { LiveAmp } from "@/data/catalog";
import { wholeAmp } from "@/app/actions/schematics";
import { getAmpSummary } from "@/data/catalog-client";
import type { Design } from "@/lib/designs";
import { dropAmp, getAmpCopy, offlineSupported, putAmp, removeApp, saveApp, setKeepsAll, useOfflineApp } from "@/lib/offline/app";
import { getCopy, onCopiesChange } from "@/lib/offline/copies";
import { useOnline } from "@/lib/offline/net";
import { clearCopies, setKept, storeFor } from "@/lib/offline/store";
import { useAuth } from "./AuthProvider";

/** Support can only be checked in the browser, after the first render. */
function useSupported() {
  const [ok, setOk] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- see above
  useEffect(() => setOk(offlineSupported()), []);
  return ok;
}

const FAILED = "Couldn’t save the app on this device. Check your connection and free space, then try again.";

/** Turns offline use on or off for this device (My designs page). */
export default function OfflinePanel() {
  const supported = useSupported();
  const app = useOfflineApp();
  const online = useOnline();
  const { user, loading } = useAuth();
  if (!supported || loading) return null;
  const ready = !!app.build;
  const saving = app.status === "saving";
  const amps = Object.keys(app.amps ?? {}).map((slug) => ({ slug, name: getAmpSummary(slug)?.name ?? slug })).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const all = async (on: boolean) => {
    if (!user) return;
    if (on && !ready && !(await saveApp())) return;
    setKeepsAll(on);
    // Listing copies everything that should be kept.
    if (on) await storeFor(user.id).list().catch(console.error);
  };
  const off = async () => {
    if (!window.confirm(user ? "Remove the offline copies from this device? Your designs stay in your account, and amps in the catalog." : "Stop offline use on this device? Your designs stay in this browser.")) return;
    await removeApp();
    if (user) await clearCopies(user.id, false).catch(console.error);
  };

  return (
    <section className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-stone-200 bg-white p-3 text-sm">
      <div className="min-w-60 flex-1">
        <strong>Offline use</strong>{" "}
        <span className="text-stone-600">
          {saving
            ? "Saving the app on this device…"
            : app.status === "failed"
              ? FAILED
              : !ready
                ? user
                  ? "View, edit and listen to designs without a connection. Choose “Keep offline” on the ones you want, or keep them all. Catalog amps have the same button, in the catalog and on their pages."
                  : "View, edit and listen to your designs without a connection. Catalog amps can be kept too: each has a button, in the catalog and on its page."
                : user
                  ? "is on. Changes you make offline go to your account when you’re back online."
                  : "is on. All the designs in this browser work without a connection."}
        </span>
        {ready && <span className="block text-xs text-stone-500">On an iPhone or iPad, add ValveLab to your Home Screen and turn this on there: Safari clears saved sites you haven’t opened for a while.</span>}
      </div>
      {ready && (
        <div className="order-last basis-full text-stone-600">
          <strong className="text-stone-900">Catalog amps kept offline:</strong>{" "}
          {amps.length
            ? amps.map((a, i) => (
                <span key={a.slug}>
                  {i > 0 && ", "}
                  <Link href={`/amps/${a.slug}`} className="underline">{a.name}</Link>
                </span>
              ))
            : "none yet. Use “Keep offline” in the catalog or on an amp’s page."}
        </div>
      )}
      {user ? (
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={!!app.all} disabled={saving || (!online && !app.all)} onChange={(e) => all(e.target.checked)} />
          Keep all my designs offline
        </label>
      ) : (
        !ready && (
          <button onClick={() => saveApp()} disabled={saving || !online} className="rounded-md bg-stone-900 px-3 py-1.5 font-semibold text-white disabled:opacity-50">
            Turn on
          </button>
        )
      )}
      {ready && !saving && (
        <button onClick={off} className="rounded-md border border-stone-300 px-3 py-1">Turn off</button>
      )}
    </section>
  );
}

/** Keep one account design on this device. Designs saved in the browser are always here. */
export function KeepOffline({ design }: { design: Design }) {
  const supported = useSupported();
  const app = useOfflineApp();
  const online = useOnline();
  const { user } = useAuth();
  const [kept, setKeptState] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const uid = user?.id;

  useEffect(() => {
    if (!uid) return;
    let active = true;
    const read = () =>
      getCopy(uid, design.id)
        .then((c) => active && setKeptState(!!c?.keep))
        .catch(() => {});
    void read();
    const stop = onCopiesChange(read);
    return () => {
      active = false;
      stop();
    };
  }, [uid, design.id]);

  if (!supported || !uid || kept === null) return null;
  const on = kept && !!app.build;
  const toggle = async () => {
    setBusy(true);
    try {
      if (on) await setKept(uid, design, false);
      else if (app.build || (await saveApp())) await setKept(uid, design, true);
      else window.alert(FAILED);
    } catch (e) {
      console.error(e);
      window.alert("Couldn’t save that design on this device.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <KeepButton
      on={on}
      busy={busy}
      disabled={!!app.all || (!online && !app.build)}
      title={app.all ? "All your designs are kept offline" : undefined}
      onClick={toggle}
    />
  );
}

/** Keep a catalog amp on this device, signed in or not. In a list, where only its slug is known, it's fetched when wanted. */
export function KeepAmpOffline({ slug, name, live }: { slug: string; name: string; live?: LiveAmp }) {
  const supported = useSupported();
  const app = useOfflineApp();
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  const kept = app.amps?.[slug];
  const on = kept !== undefined && !!app.build;

  // This page is newer than the copy: update it.
  useEffect(() => {
    if (!live || kept === undefined || kept >= live.revision || !navigator.onLine) return;
    putAmp(live).catch(console.error);
  }, [kept, live]);

  if (!supported) return null;
  const toggle = async () => {
    setBusy(true);
    try {
      if (on) await dropAmp(slug);
      else if (app.build || (await saveApp())) {
        const whole = live ?? (await wholeAmp(slug));
        if (!whole) throw new Error("No such amp");
        await putAmp(whole);
        if (!(await getAmpCopy(slug))) throw new Error("The copy wasn't saved");
      } else window.alert(FAILED);
    } catch (e) {
      console.error(e);
      window.alert("Couldn’t save that amp on this device.");
    } finally {
      setBusy(false);
    }
  };
  return <KeepButton on={on} busy={busy} of={name} disabled={!online && !(on || (live && app.build))} onClick={toggle} />;
}

function KeepButton({ on, busy, of, disabled, title, onClick }: { on: boolean; busy: boolean; /** What it keeps, where there are many of these */ of?: string; disabled: boolean; title?: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      aria-label={of && `Keep ${of} offline`}
      disabled={busy || disabled}
      title={title ? title : on ? "Kept on this device. Click to stop." : "Keep a copy on this device, to view, edit and listen to without a connection"}
      className={`rounded-md border px-3 py-1 text-sm disabled:opacity-60 ${on ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-stone-300"}`}
    >
      {busy ? "Saving…" : on ? "✓ Offline" : "Keep offline"}
    </button>
  );
}
