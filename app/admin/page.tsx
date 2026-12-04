"use client";

import { useEffect, useState } from "react";

type Participant = { id: string; username: string };
type BlockedUser = { id: string; nickname: string };

export default function Admin() {
  const [logged, setLogged] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [blockNickname, setBlockNickname] = useState("");
  const [winner, setWinner] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const r = await fetch("/api/admin/participants", { cache: "no-store" });
    if (r.ok) {
      const d = await r.json();
      setParticipants(d.participants || []);
      setBlockedUsers(d.blockedUsers || []);
      setLogged(true);
    } else {
      setLogged(false);
    }
  }

  useEffect(() => { load(); }, []);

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

  async function blockUser(e: React.FormEvent) {
    e.preventDefault();
    const nickname = blockNickname.trim();
    if (!nickname) return;
    if (!confirm(`Навсегда заблокировать ник «${nickname}» во всех розыгрышах?`)) return;
    setBusy(true);
    setMessage("");
    const r = await fetch("/api/admin/participants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickname })
    });
    const d = await r.json();
    if (r.ok) {
      setBlockNickname("");
      setMessage(`Ник «${nickname}» заблокирован во всех розыгрышах`);
      await load();
    } else {
      setMessage(d.error || "Не удалось заблокировать ник");
    }
    setBusy(false);
  }

  async function unblockUser(user: BlockedUser) {
    if (!confirm(`Снять блокировку с ника «${user.nickname}»?`)) return;
    setBusy(true);
    setMessage("");
    const r = await fetch("/api/admin/participants", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id })
    });
    const d = await r.json();
    if (r.ok) {
      setBlockedUsers(current => current.filter(item => item.id !== user.id));
      setMessage(`Блокировка ника «${user.nickname}» снята`);
    } else {
      setMessage(d.error || "Не удалось снять блокировку");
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
            <button type="button" className="secondary" disabled={busy} onClick={() => deleteParticipant(p)} aria-label={`Удалить ${p.username}`}>
              Удалить
            </button>
          </div>
        ))}

        <h2>ЧЁРНЫЙ СПИСОК</h2>
        <form onSubmit={blockUser}>
          <input value={blockNickname} onChange={e => setBlockNickname(e.target.value)} placeholder="Ник для блокировки" minLength={2} maxLength={24} required />
          <button type="submit" disabled={busy}>{busy ? "Подождите..." : "Заблокировать навсегда"}</button>
        </form>
        {blockedUsers.length === 0 ? (
          <p>Заблокированных пользователей пока нет</p>
        ) : blockedUsers.map(user => (
          <div className="participant" key={user.id}>
            <span>{user.nickname}</span>
            <button type="button" className="secondary" disabled={busy} onClick={() => unblockUser(user)}>
              Разблокировать
            </button>
          </div>
        ))}
        <a className="back" href="/">← На публичную страницу</a>
      </section>
    </main>
  );
}
