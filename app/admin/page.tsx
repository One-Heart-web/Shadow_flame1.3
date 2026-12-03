"use client";

import { useEffect, useState } from "react";

type Participant = { id: string; username: string };

export default function Admin() {
  const [logged, setLogged] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [winner, setWinner] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const r = await fetch("/api/admin/participants", { cache: "no-store" });
    if (r.ok) {
      const d = await r.json();
      setParticipants(d.participants || []);
      setLogged(true);
    } else {
      setLogged(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    const d = await r.json();
    setMessage(d.error || "");
    if (r.ok) {
      setLogged(true);
      await load();
    }
    setBusy(false);
  }

  async function draw() {
    if (!confirm("Провести розыгрыш среди всех участников?")) return;
    setBusy(true);
    setMessage("");
    setWinner("");
    const r = await fetch("/api/admin/draw", { method: "POST" });
    const d = await r.json();
    setBusy(false);
    if (r.ok) {
      setWinner(d.winner.username);
      await load();
    } else {
      setMessage(d.error || "Не удалось провести розыгрыш");
    }
  }

  async function deleteParticipant(participant: Participant) {
    if (!confirm(`Удалить участника «${participant.username}» из розыгрыша?`)) return;

    setBusy(true);
    setMessage("");
    const r = await fetch("/api/admin/participants", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: participant.id })
    });
    const d = await r.json();
    if (r.ok) {
      setParticipants(current => current.filter(p => p.id !== participant.id));
      setMessage(`Участник «${participant.username}» удалён`);
    } else {
      setMessage(d.error || "Не удалось удалить участника");
    }
    setBusy(false);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setLogged(false);
    setPassword("");
  }

  if (!logged) {
    return (
      <main className="adminShell">
        <a className="brand" href="/">SHADOW <span>FLAME</span></a>
        <form className="loginCard" onSubmit={login}>
          <div className="eyebrow">CONTROL PANEL</div>
          <h1>ВХОД АДМИНИСТРАТОРА</h1>
          <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Логин" required />
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Пароль" required />
          <button disabled={busy}>{busy ? "Входим..." : "Войти"}</button>
          {message && <p className="message">{message}</p>}
          <a className="back" href="/">← На главную</a>
        </form>
      </main>
    );
  }

  return (
    <main className="adminShell">
      <header className="top">
        <a className="brand" href="/">SHADOW <span>FLAME</span></a>
        <button className="secondary" onClick={logout}>Выйти</button>
      </header>
      <section className="adminPanel">
        <div className="eyebrow">CONTROL PANEL</div>
        <h1>АДМИНИСТРИРОВАНИЕ</h1>
        <div className="adminStats">Всего участников: <b>{participants.length}</b></div>
        <button onClick={draw} disabled={busy || participants.length === 0}>
          {busy ? "Проводим..." : "Выбрать победителя"}
        </button>
        {winner && <div className="winner"><span>ПОБЕДИТЕЛЬ</span><strong>{winner}</strong></div>}
        {message && <p className="message">{message}</p>}
        <h2>УЧАСТНИКИ</h2>
        {participants.map((p, i) => (
          <div className="participant" key={p.id}>
            <span className="number">{i + 1}</span>
            <span>{p.username}</span>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => deleteParticipant(p)}
              aria-label={`Удалить ${p.username}`}
            >
              Удалить
            </button>
          </div>
        ))}
        <a className="back" href="/">← На публичную страницу</a>
      </section>
    </main>
  );
}
