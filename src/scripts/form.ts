export function send(id: string, url: string, extra: Record<string, string>, done: string) {
  const f = document.getElementById(id) as HTMLFormElement;
  const msg = f.querySelector<HTMLElement>('.msg')!, btn = f.querySelector<HTMLButtonElement>('button')!;
  const show = (text: string, bad = false) => { msg.textContent = text; msg.classList.toggle('bad', bad); msg.hidden = false; msg.focus(); };
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const label = btn.textContent; btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(new FormData(f)), ...extra }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { f.reset(); show(done); } else show(j.error ?? 'That did not go through. Wait a minute and send it again.', true);
    } catch { show('No connection. Your text is still here, so check your network and send it again.', true); }
    btn.disabled = false; btn.textContent = label;
  });
}
